import requests

BASE = "http://localhost:8000"

# Test 1: Register
print("=== TEST 1: Register new user ===")
r = requests.post(f"{BASE}/api/auth/register", json={"name": "Test Flow", "email": "testflow888@test.com", "password": "Test@123", "phone": "9876543211", "role": "customer"})
print(f"  Status: {r.status_code}")
print(f"  Response: {r.json()}")

# Test 2: Login before verifying (should get 403)
print("\n=== TEST 2: Login before email verification ===")
r2 = requests.post(f"{BASE}/api/auth/login", json={"email": "testflow888@test.com", "password": "Test@123"})
print(f"  Status: {r2.status_code}")
print(f"  Response: {r2.json()}")
detail = r2.json().get("detail", "")
print(f"  Contains 'verify': {'verify' in detail.lower()}")

# Test 3: Login with wrong email
print("\n=== TEST 3: Login with non-existent email ===")
r3 = requests.post(f"{BASE}/api/auth/login", json={"email": "nobody@test.com", "password": "Test@123"})
print(f"  Status: {r3.status_code}")
print(f"  Response: {r3.json()}")

# Test 4: Login with wrong password
print("\n=== TEST 4: Login with wrong password ===")
r4 = requests.post(f"{BASE}/api/auth/login", json={"email": "testflow888@test.com", "password": "wrongpass"})
print(f"  Status: {r4.status_code}")
print(f"  Response: {r4.json()}")

# Test 5: Resend verification
print("\n=== TEST 5: Resend verification OTP ===")
r5 = requests.post(f"{BASE}/api/auth/resend-verification", json={"email": "testflow888@test.com"})
print(f"  Status: {r5.status_code}")
print(f"  Response: {r5.json()}")
