from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional, Dict
import os
import uuid
import random
import logging
from datetime import datetime, timezone
from services.email_notifications import send_email, get_email_template, NOTIFICATION_EMAIL
from database import db

logger = logging.getLogger(__name__)

router = APIRouter()

# Models
class PropertyType(BaseModel):
    property_type_id: str
    label: str
    value: str
    rate_per_sqft: int  # Base rate (Basic design)
    premium_rate: int   # Premium rate per sqft
    luxury_rate: int    # Luxury rate per sqft
    icon: str

class DesignType(BaseModel):
    design_type_id: str
    label: str
    value: str
    multiplier: float
    icon: str

class AddOnService(BaseModel):
    addon_id: str
    label: str
    value: str
    cost: int
    icon: str
    description: str

# Update models for admin
class PropertyTypeUpdate(BaseModel):
    rate_per_sqft: Optional[int] = None
    premium_rate: Optional[int] = None
    luxury_rate: Optional[int] = None

class AddOnUpdate(BaseModel):
    cost: Optional[int] = None
    description: Optional[str] = None

# Quotation submission model
class QuotationServiceItem(BaseModel):
    label: str
    value: str
    cost: int

class QuotationSubmit(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    mode: Optional[str] = None
    design_scope: Optional[str] = None
    project_type: Optional[str] = None
    interior_quality: Optional[str] = None
    square_feet: Optional[int] = None
    services: List[QuotationServiceItem] = []
    total: int

# POST - Submit a new quotation
@router.post("/quotations")
async def create_quotation(data: QuotationSubmit):
    quotation = data.dict()
    quotation["quotation_id"] = str(random.randint(100000000000, 999999999999))
    quotation["status"] = "pending"
    quotation["created_at"] = datetime.now(timezone.utc)

    await db.quotations.insert_one(quotation)

    # Build services list for email
    services_text = ""
    if data.services:
        services_text = "".join(
            f"<tr><td style='padding:8px;border-bottom:1px solid #eee'>{s.label}</td>"
            f"<td style='padding:8px;border-bottom:1px solid #eee;text-align:right'>₹{s.cost:,}</td></tr>"
            for s in data.services
        )

    content = f"""
    <h2>New Quotation Received</h2>
    <div class="info-box">
        <p><strong>Quotation ID:</strong> {quotation["quotation_id"]}</p>
        <p><strong>Customer Name:</strong> {data.name}</p>
        <p><strong>Phone:</strong> {data.phone}</p>
        <p><strong>Email:</strong> {data.email or 'Not provided'}</p>
        <p><strong>Mode:</strong> {data.mode or 'N/A'}</p>
        <p><strong>Design Scope:</strong> {data.design_scope or 'N/A'}</p>
        <p><strong>Project Type:</strong> {data.project_type or 'N/A'}</p>
        <p><strong>Interior Quality:</strong> {data.interior_quality or 'N/A'}</p>
        <p><strong>Area:</strong> {f'{data.square_feet} sq.ft' if data.square_feet else 'N/A'}</p>
    </div>
    {"<h3>Selected Services</h3><table style='width:100%;border-collapse:collapse'>" + services_text + "</table>" if services_text else ""}
    <div class="info-box" style="background:#E8F5E9">
        <p style="font-size:20px;font-weight:bold;color:#388E3C;margin:0">Total: ₹{data.total:,}</p>
    </div>
    <p style="color:#666;font-size:13px">Submitted on {datetime.now(timezone.utc).strftime('%d %b %Y, %I:%M %p')} UTC</p>
    """

    # Send to Lhasa Interiors (admin)
    try:
        html_body = get_email_template(content, "New Quotation Request")
        send_email(NOTIFICATION_EMAIL, f"New Quote - {data.name} - ₹{data.total:,}", html_body)
    except Exception as e:
        logger.error(f"Failed to send admin quotation email: {e}")

    # Send confirmation to Customer
    if data.email:
        customer_services = ""
        if data.services:
            customer_services = "".join(
                f"<tr><td style='padding:8px;border-bottom:1px solid #eee'>{s.label}</td>"
                f"<td style='padding:8px;border-bottom:1px solid #eee;text-align:right'>₹{s.cost:,}</td></tr>"
                for s in data.services
            )
        customer_content = f"""
        <h2>Your Quotation from Lhasa Interiors</h2>
        <p>Hi <strong>{data.name}</strong>,</p>
        <p>Thank you for your interest in Lhasa Interiors! Here is a summary of your quotation:</p>
        <div class="info-box">
            <p><strong>Quotation ID:</strong> {quotation["quotation_id"]}</p>
            <p><strong>Project Type:</strong> {data.project_type or 'N/A'}</p>
            <p><strong>Design Scope:</strong> {data.design_scope or 'N/A'}</p>
            <p><strong>Interior Quality:</strong> {data.interior_quality or 'N/A'}</p>
            <p><strong>Area:</strong> {f'{data.square_feet} sq.ft' if data.square_feet else 'N/A'}</p>
        </div>
        {"<h3>Selected Services</h3><table style='width:100%;border-collapse:collapse'>" + customer_services + "</table>" if customer_services else ""}
        <div class="info-box" style="background:#E8F5E9">
            <p style="font-size:20px;font-weight:bold;color:#388E3C;margin:0">Estimated Total: ₹{data.total:,}</p>
        </div>
        <p>Our design expert will call you at <strong>{data.phone}</strong> to discuss your project in detail.</p>
        <p style="margin-top:20px">For any queries, call us at <strong>+91-8448333561</strong> or WhatsApp us.</p>
        """
        try:
            customer_html = get_email_template(customer_content, "Your Quotation - Lhasa Interiors")
            send_email(data.email, f"Your Quotation - ₹{data.total:,} - Lhasa Interiors", customer_html)
        except Exception as e:
            logger.error(f"Failed to send customer quotation email: {e}")

    return {
        "message": "Quotation submitted successfully",
        "quotation_id": quotation["quotation_id"],
    }

# GET all property types
@router.get("/pricing/property-types")
async def get_property_types():
    property_types = await db.property_types.find({}, {"_id": 0}).to_list(100)
    return property_types

# GET all design types
@router.get("/pricing/design-types")
async def get_design_types():
    design_types = await db.design_types.find({}, {"_id": 0}).to_list(100)
    return design_types

# GET all add-on services
@router.get("/pricing/addons")
async def get_addons():
    addons = await db.addons.find({}, {"_id": 0}).to_list(100)
    return addons

# ============================================
# ADMIN ENDPOINTS FOR PRICING MANAGEMENT
# ============================================

# Update property type pricing (Admin only)
@router.put("/pricing/property-types/{property_type_id}")
async def update_property_type_pricing(property_type_id: str, update_data: PropertyTypeUpdate):
    """Update pricing for a specific property type - Admin only"""
    update_fields = {}
    if update_data.rate_per_sqft is not None:
        update_fields["rate_per_sqft"] = update_data.rate_per_sqft
    if update_data.premium_rate is not None:
        update_fields["premium_rate"] = update_data.premium_rate
    if update_data.luxury_rate is not None:
        update_fields["luxury_rate"] = update_data.luxury_rate
    
    if not update_fields:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await db.property_types.update_one(
        {"property_type_id": property_type_id},
        {"$set": update_fields}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Property type not found")
    
    return {"message": f"Property type '{property_type_id}' pricing updated successfully"}

# Update addon pricing (Admin only)
@router.put("/pricing/addons/{addon_id}")
async def update_addon_pricing(addon_id: str, update_data: AddOnUpdate):
    """Update pricing for a specific addon - Admin only"""
    update_fields = {}
    if update_data.cost is not None:
        update_fields["cost"] = update_data.cost
    if update_data.description is not None:
        update_fields["description"] = update_data.description
    
    if not update_fields:
        raise HTTPException(status_code=400, detail="No fields to update")
    
    result = await db.addons.update_one(
        {"addon_id": addon_id},
        {"$set": update_fields}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Addon not found")
    
    return {"message": f"Addon '{addon_id}' pricing updated successfully"}

# Get all pricing summary (Admin dashboard)
@router.get("/pricing/summary")
async def get_pricing_summary():
    """Get complete pricing summary for admin dashboard"""
    property_types = await db.property_types.find({}, {"_id": 0}).to_list(100)
    design_types = await db.design_types.find({}, {"_id": 0}).to_list(100)
    addons = await db.addons.find({}, {"_id": 0}).to_list(100)
    
    return {
        "property_types": property_types,
        "design_types": design_types,
        "addons": addons
    }

# Bulk update pricing (Admin only)
@router.post("/pricing/bulk-update")
async def bulk_update_pricing(updates: Dict):
    """
    Bulk update pricing for multiple property types
    Expected format:
    {
        "property_types": {
            "apartment": {"rate_per_sqft": 1500, "premium_rate": 2000, "luxury_rate": 2200},
            "villa": {...}
        },
        "addons": {
            "kitchen": {"cost": 150000},
            ...
        }
    }
    """
    results = {"updated": [], "errors": []}
    
    # Update property types
    if "property_types" in updates:
        for prop_id, rates in updates["property_types"].items():
            try:
                await db.property_types.update_one(
                    {"property_type_id": prop_id},
                    {"$set": rates}
                )
                results["updated"].append(f"property_type:{prop_id}")
            except Exception as e:
                results["errors"].append(f"property_type:{prop_id} - {str(e)}")
    
    # Update addons
    if "addons" in updates:
        for addon_id, data in updates["addons"].items():
            try:
                await db.addons.update_one(
                    {"addon_id": addon_id},
                    {"$set": data}
                )
                results["updated"].append(f"addon:{addon_id}")
            except Exception as e:
                results["errors"].append(f"addon:{addon_id} - {str(e)}")
    
    return results

# Seed pricing data with new structure
@router.post("/pricing/seed")
async def seed_pricing_data():
    # Check if already seeded
    existing = await db.property_types.count_documents({})
    if existing > 0:
        return {"message": "Pricing data already seeded"}
    
    # Property types with rates per design type
    # Basic rate is the base, Premium and Luxury have specific rates
    property_types = [
        {
            "property_type_id": "apartment",
            "label": "Apartment",
            "value": "apartment",
            "rate_per_sqft": 1500,      # Basic rate
            "premium_rate": 2000,        # Premium rate
            "luxury_rate": 2200,         # Luxury rate (+200 from premium)
            "icon": "home"
        },
        {
            "property_type_id": "villa",
            "label": "Villa",
            "value": "villa",
            "rate_per_sqft": 1500,       # Basic rate (same as apartment)
            "premium_rate": 2300,        # Premium rate as requested
            "luxury_rate": 2500,         # Luxury rate (+200)
            "icon": "business"
        },
        {
            "property_type_id": "office",
            "label": "Office",
            "value": "office",
            "rate_per_sqft": 1500,       # Basic rate
            "premium_rate": 1900,        # Premium rate as requested
            "luxury_rate": 2100,         # Luxury rate (+200)
            "icon": "briefcase"
        },
        {
            "property_type_id": "restaurant",
            "label": "Restaurant",
            "value": "restaurant",
            "rate_per_sqft": 1500,       # Basic rate
            "premium_rate": 2500,        # Premium rate as requested
            "luxury_rate": 2700,         # Luxury rate (+200)
            "icon": "restaurant"
        }
    ]
    
    # Design types - kept for reference but rates come from property_types
    design_types = [
        {
            "design_type_id": "basic",
            "label": "Basic",
            "value": "basic",
            "multiplier": 1.0,
            "icon": "star-outline"
        },
        {
            "design_type_id": "premium",
            "label": "Premium",
            "value": "premium",
            "multiplier": 1.0,  # Not used anymore, rates are explicit
            "icon": "star-half"
        },
        {
            "design_type_id": "luxury",
            "label": "Luxury",
            "value": "luxury",
            "multiplier": 1.0,  # Not used anymore, rates are explicit
            "icon": "star"
        }
    ]
    
    # Add-on services
    addons = [
        {
            "addon_id": "kitchen",
            "label": "Modular Kitchen",
            "value": "kitchen",
            "cost": 150000,
            "icon": "restaurant",
            "description": "Premium modular kitchen with appliances"
        },
        {
            "addon_id": "bedroom",
            "label": "Master Bedroom",
            "value": "bedroom",
            "cost": 80000,
            "icon": "bed",
            "description": "Complete bedroom setup with wardrobe"
        },
        {
            "addon_id": "bathroom",
            "label": "Bathroom",
            "value": "bathroom",
            "cost": 60000,
            "icon": "water",
            "description": "Full bathroom renovation"
        },
        {
            "addon_id": "ceiling",
            "label": "False Ceiling",
            "value": "ceiling",
            "cost": 40000,
            "icon": "layers",
            "description": "Designer false ceiling with lighting"
        },
        {
            "addon_id": "lighting",
            "label": "Premium Lighting",
            "value": "lighting",
            "cost": 35000,
            "icon": "bulb",
            "description": "LED and ambient lighting setup"
        },
        {
            "addon_id": "furniture",
            "label": "Custom Furniture",
            "value": "furniture",
            "cost": 100000,
            "icon": "cube",
            "description": "Designer furniture pieces"
        }
    ]
    
    await db.property_types.insert_many(property_types)
    await db.design_types.insert_many(design_types)
    await db.addons.insert_many(addons)
    
    return {"message": "Pricing data seeded successfully"}

# Reset and reseed pricing data (Admin only - use with caution)
@router.post("/pricing/reset")
async def reset_pricing_data():
    """Reset all pricing data and reseed with new values"""
    # Drop existing collections
    await db.property_types.delete_many({})
    await db.design_types.delete_many({})
    await db.addons.delete_many({})
    
    # Reseed
    return await seed_pricing_data()
