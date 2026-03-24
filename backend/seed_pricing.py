import asyncio
import sys
sys.path.insert(0, '/app/backend')
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os

load_dotenv(Path(__file__).parent / '.env')
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'lhasa_db')]

async def seed():
    # Check if already seeded
    existing = await db.property_types.count_documents({})
    if existing > 0:
        print("✅ Pricing data already exists")
        return
    
    # Property types
    property_types = [
        {"property_type_id": "apartment", "label": "Apartment", "value": "apartment", "rate_per_sqft": 1500, "icon": "home"},
        {"property_type_id": "villa", "label": "Villa", "value": "villa", "rate_per_sqft": 2000, "icon": "business"},
        {"property_type_id": "office", "label": "Office", "value": "office", "rate_per_sqft": 1800, "icon": "briefcase"},
        {"property_type_id": "restaurant", "label": "Restaurant", "value": "restaurant", "rate_per_sqft": 2200, "icon": "restaurant"}
    ]
    
    # Design types
    design_types = [
        {"design_type_id": "basic", "label": "Basic", "value": "basic", "multiplier": 1.0, "icon": "star-outline"},
        {"design_type_id": "premium", "label": "Premium", "value": "premium", "multiplier": 1.5, "icon": "star-half"},
        {"design_type_id": "luxury", "label": "Luxury", "value": "luxury", "multiplier": 2.0, "icon": "star"}
    ]
    
    # Add-ons
    addons = [
        {"addon_id": "kitchen", "label": "Modular Kitchen", "value": "kitchen", "cost": 150000, "icon": "restaurant", "description": "Premium modular kitchen"},
        {"addon_id": "bedroom", "label": "Master Bedroom", "value": "bedroom", "cost": 80000, "icon": "bed", "description": "Complete bedroom setup"},
        {"addon_id": "bathroom", "label": "Bathroom", "value": "bathroom", "cost": 60000, "icon": "water", "description": "Full bathroom renovation"},
        {"addon_id": "ceiling", "label": "False Ceiling", "value": "ceiling", "cost": 40000, "icon": "layers", "description": "Designer false ceiling"},
        {"addon_id": "lighting", "label": "Premium Lighting", "value": "lighting", "cost": 35000, "icon": "bulb", "description": "LED lighting setup"},
        {"addon_id": "furniture", "label": "Custom Furniture", "value": "furniture", "cost": 100000, "icon": "cube", "description": "Designer furniture"}
    ]
    
    await db.property_types.insert_many(property_types)
    await db.design_types.insert_many(design_types)
    await db.addons.insert_many(addons)
    print("✅ Pricing data seeded successfully!")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed())
