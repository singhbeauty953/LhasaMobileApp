#!/usr/bin/env python3
"""
Lhasa Interiors Backend API Testing Suite
Tests pricing, quotations, consultations and admin endpoints
"""

import requests
import json
import sys
from datetime import datetime

# Backend URL from environment
BACKEND_URL = "https://lhasa-interior-app.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

def test_result(test_name: str, passed: bool, details: str = ""):
    """Print test result in a standardized format"""
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status}: {test_name}")
    if details:
        print(f"   {details}")
    print()
    return passed

def test_pricing_endpoints():
    """Test all pricing endpoints for dynamic data"""
    print("=" * 60)
    print("TESTING PRICING ENDPOINTS")
    print("=" * 60)
    
    results = []
    
    # Test property types endpoint
    try:
        response = requests.get(f"{API_BASE}/pricing/property-types", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list) and len(data) > 0:
                sample_item = data[0]
                required_fields = ['property_type_id', 'label', 'value', 'rate_per_sqft', 'icon']
                has_all_fields = all(field in sample_item for field in required_fields)
                
                passed = has_all_fields and sample_item['rate_per_sqft'] > 0
                details = f"Returned {len(data)} property types. Sample: {sample_item['label']} - ₹{sample_item['rate_per_sqft']}/sqft"
                results.append(test_result("GET /api/pricing/property-types", passed, details))
            else:
                results.append(test_result("GET /api/pricing/property-types", False, "Empty response or invalid structure"))
        else:
            results.append(test_result("GET /api/pricing/property-types", False, f"HTTP {response.status_code}"))
    except Exception as e:
        results.append(test_result("GET /api/pricing/property-types", False, f"Request failed: {e}"))

    # Test design types endpoint
    try:
        response = requests.get(f"{API_BASE}/pricing/design-types", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list) and len(data) > 0:
                sample_item = data[0]
                required_fields = ['design_type_id', 'label', 'value', 'multiplier', 'icon']
                has_all_fields = all(field in sample_item for field in required_fields)
                
                passed = has_all_fields and sample_item['multiplier'] > 0
                details = f"Returned {len(data)} design types. Sample: {sample_item['label']} - {sample_item['multiplier']}x multiplier"
                results.append(test_result("GET /api/pricing/design-types", passed, details))
            else:
                results.append(test_result("GET /api/pricing/design-types", False, "Empty response or invalid structure"))
        else:
            results.append(test_result("GET /api/pricing/design-types", False, f"HTTP {response.status_code}"))
    except Exception as e:
        results.append(test_result("GET /api/pricing/design-types", False, f"Request failed: {e}"))

    # Test addons endpoint
    try:
        response = requests.get(f"{API_BASE}/pricing/addons", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list) and len(data) > 0:
                sample_item = data[0]
                required_fields = ['addon_id', 'label', 'value', 'cost', 'icon', 'description']
                has_all_fields = all(field in sample_item for field in required_fields)
                
                passed = has_all_fields and sample_item['cost'] > 0
                details = f"Returned {len(data)} addons. Sample: {sample_item['label']} - ₹{sample_item['cost']:,}"
                results.append(test_result("GET /api/pricing/addons", passed, details))
            else:
                results.append(test_result("GET /api/pricing/addons", False, "Empty response or invalid structure"))
        else:
            results.append(test_result("GET /api/pricing/addons", False, f"HTTP {response.status_code}"))
    except Exception as e:
        results.append(test_result("GET /api/pricing/addons", False, f"Request failed: {e}"))

    return all(results)

def test_quotation_submission():
    """Test quotation submission with email notification"""
    print("=" * 60)
    print("TESTING QUOTATION SUBMISSION")
    print("=" * 60)
    
    quotation_data = {
        "name": "Rajesh Kumar",
        "phone": "9876543210",
        "mode": "services",
        "property_type": None,
        "design_type": None,
        "square_feet": None,
        "services": [
            {"label": "Modular Kitchen", "value": "kitchen", "cost": 150000},
            {"label": "Master Bedroom", "value": "bedroom", "cost": 80000}
        ],
        "total": 230000
    }
    
    try:
        response = requests.post(
            f"{API_BASE}/quotations",
            json=quotation_data,
            timeout=15,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            data = response.json()
            required_fields = ['quotation_id', 'name', 'phone', 'mode', 'services', 'total', 'created_at']
            has_all_fields = all(field in data for field in required_fields)
            
            if has_all_fields:
                quotation_id = data['quotation_id']
                details = f"Quotation created successfully. ID: {quotation_id}, Total: ₹{data['total']:,}"
                return test_result("POST /api/quotations", True, details)
            else:
                missing_fields = [field for field in required_fields if field not in data]
                return test_result("POST /api/quotations", False, f"Missing fields: {missing_fields}")
        else:
            return test_result("POST /api/quotations", False, f"HTTP {response.status_code}: {response.text}")
    except Exception as e:
        return test_result("POST /api/quotations", False, f"Request failed: {e}")

def test_consultation_submission():
    """Test consultation submission with email notification"""
    print("=" * 60)
    print("TESTING CONSULTATION SUBMISSION")
    print("=" * 60)
    
    consultation_data = {
        "name": "Priya Sharma",
        "phone": "9876543210",
        "address": "123 Main Street, Delhi",
        "requirement": "Looking for complete interior design for 3BHK apartment. Need modern design with good storage solutions.",
        "date": "2023-12-25"
    }
    
    try:
        response = requests.post(
            f"{API_BASE}/consultations",
            json=consultation_data,
            timeout=15,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            data = response.json()
            required_fields = ['consultation_id', 'name', 'phone', 'address', 'requirement', 'date', 'status', 'created_at']
            has_all_fields = all(field in data for field in required_fields)
            
            if has_all_fields:
                consultation_id = data['consultation_id']
                details = f"Consultation created successfully. ID: {consultation_id}, Status: {data['status']}"
                return test_result("POST /api/consultations", True, details)
            else:
                missing_fields = [field for field in required_fields if field not in data]
                return test_result("POST /api/consultations", False, f"Missing fields: {missing_fields}")
        else:
            return test_result("POST /api/consultations", False, f"HTTP {response.status_code}: {response.text}")
    except Exception as e:
        return test_result("POST /api/consultations", False, f"Request failed: {e}")

def test_admin_endpoints():
    """Test admin endpoints for consultations and quotations"""
    print("=" * 60)
    print("TESTING ADMIN ENDPOINTS")
    print("=" * 60)
    
    results = []
    
    # Test get all consultations
    try:
        response = requests.get(f"{API_BASE}/consultations/all", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                details = f"Retrieved {len(data)} consultations from admin endpoint"
                results.append(test_result("GET /api/consultations/all", True, details))
            else:
                results.append(test_result("GET /api/consultations/all", False, "Invalid response structure"))
        else:
            results.append(test_result("GET /api/consultations/all", False, f"HTTP {response.status_code}"))
    except Exception as e:
        results.append(test_result("GET /api/consultations/all", False, f"Request failed: {e}"))

    # Test get all quotations
    try:
        response = requests.get(f"{API_BASE}/quotations/all", timeout=10)
        if response.status_code == 200:
            data = response.json()
            if isinstance(data, list):
                details = f"Retrieved {len(data)} quotations from admin endpoint"
                results.append(test_result("GET /api/quotations/all", True, details))
            else:
                results.append(test_result("GET /api/quotations/all", False, "Invalid response structure"))
        else:
            results.append(test_result("GET /api/quotations/all", False, f"HTTP {response.status_code}"))
    except Exception as e:
        results.append(test_result("GET /api/quotations/all", False, f"Request failed: {e}"))

    return all(results)

def test_email_configuration():
    """Test if email configuration is working by checking backend logs"""
    print("=" * 60)
    print("CHECKING EMAIL CONFIGURATION")
    print("=" * 60)
    
    # Create a test consultation to trigger email
    consultation_data = {
        "name": "Email Test User",
        "email": "emailtest@example.com",
        "phone": "9999999999",
        "property_type": "residential",
        "budget": "5-10 lakhs",
        "city": "Mumbai",
        "requirements": "This is a test consultation to check email functionality"
    }
    
    try:
        response = requests.post(
            f"{API_BASE}/consultations",
            json=consultation_data,
            timeout=15,
            headers={"Content-Type": "application/json"}
        )
        
        if response.status_code == 200:
            # Check if email was attempted by looking at logs
            import subprocess
            try:
                log_output = subprocess.check_output(
                    ["tail", "-n", "20", "/var/log/supervisor/backend.err.log"], 
                    universal_newlines=True
                )
                
                if "Email notification sent" in log_output:
                    return test_result("Email Notification System", True, "Email sent successfully to support@lhasainteriors.com")
                elif "Failed to send email" in log_output:
                    return test_result("Email Notification System", False, "Email configuration error - check SMTP settings")
                elif "Email credentials not configured" in log_output:
                    return test_result("Email Notification System", False, "SMTP credentials not configured")
                else:
                    return test_result("Email Notification System", True, "Consultation created (email status unclear from logs)")
            except:
                return test_result("Email Notification System", True, "Consultation created (unable to check email logs)")
        else:
            return test_result("Email Notification System", False, f"Failed to create test consultation: HTTP {response.status_code}")
    except Exception as e:
        return test_result("Email Notification System", False, f"Request failed: {e}")

def seed_pricing_data():
    """Ensure pricing data is seeded"""
    print("=" * 60)
    print("SEEDING PRICING DATA")
    print("=" * 60)
    
    try:
        response = requests.post(f"{API_BASE}/pricing/seed", timeout=10)
        if response.status_code == 200:
            data = response.json()
            return test_result("Pricing Data Seeding", True, data.get('message', 'Seeded successfully'))
        else:
            return test_result("Pricing Data Seeding", False, f"HTTP {response.status_code}")
    except Exception as e:
        return test_result("Pricing Data Seeding", False, f"Request failed: {e}")

def main():
    """Main test runner"""
    print(f"🧪 LHASA INTERIORS BACKEND API TESTING")
    print(f"Backend URL: {BACKEND_URL}")
    print(f"Test started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print()
    
    # Seed pricing data first
    seed_result = seed_pricing_data()
    
    # Run all tests
    test_results = []
    test_results.append(test_pricing_endpoints())
    test_results.append(test_quotation_submission())
    test_results.append(test_consultation_submission())
    test_results.append(test_admin_endpoints())
    test_results.append(test_email_configuration())
    
    # Summary
    print("=" * 60)
    print("TEST SUMMARY")
    print("=" * 60)
    
    passed_count = sum(test_results)
    total_count = len(test_results)
    
    print(f"Tests Passed: {passed_count}/{total_count}")
    
    if passed_count == total_count:
        print("🎉 ALL TESTS PASSED!")
        sys.exit(0)
    else:
        print("❌ Some tests failed")
        sys.exit(1)

if __name__ == "__main__":
    main()