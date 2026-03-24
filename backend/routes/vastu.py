"""
Vastu Consultation Routes - Booking for Vastu Consultation and Remedies
"""

from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel, Field
from typing import Optional, Literal
from datetime import datetime, timezone
import uuid
import os
from motor.motor_asyncio import AsyncIOMotorClient
import logging

from routes.auth import get_current_user, require_auth, require_admin, TokenData

# Import email notification service
import sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from services.email_notifications import send_email, get_email_template, NOTIFICATION_EMAIL

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/vastu", tags=["Vastu"])

# MongoDB connection
from database import db


# ============================================
# MODELS
# ============================================

class VastuBookingCreate(BaseModel):
    name: str = Field(..., min_length=2)
    phone: str = Field(..., min_length=10)
    email: Optional[str] = None
    consultation_type: Literal['consultation', 'remedy', 'both'] = 'consultation'
    property_type: str  # residential, commercial, etc.
    address: Optional[str] = None
    preferred_date: Optional[str] = None
    preferred_time: Optional[str] = None
    message: Optional[str] = None


class VastuBookingResponse(BaseModel):
    booking_id: str
    name: str
    phone: str
    email: Optional[str]
    consultation_type: str
    property_type: str
    address: Optional[str]
    preferred_date: Optional[str]
    preferred_time: Optional[str]
    message: Optional[str]
    status: str
    created_at: datetime


# ============================================
# EMAIL NOTIFICATION
# ============================================

def notify_admin_vastu_booking(
    customer_name: str,
    customer_phone: str,
    customer_email: Optional[str],
    booking_id: str,
    consultation_type: str,
    property_type: str,
    address: Optional[str],
    preferred_date: Optional[str],
    message: Optional[str]
) -> bool:
    """Notify admin when a new Vastu consultation is booked"""
    type_labels = {
        'consultation': 'Vastu Consultation',
        'remedy': 'Vastu Remedy',
        'both': 'Consultation + Remedy'
    }
    
    content = f"""
    <h2>🕉️ New Vastu Booking Request</h2>
    <p>A new Vastu consultation request has been submitted.</p>
    
    <div style="background: #FFF3E0; padding: 15px; border-radius: 8px; margin: 15px 0;">
        <p><strong>Customer:</strong> {customer_name}</p>
        <p><strong>Phone:</strong> {customer_phone}</p>
        {"<p><strong>Email:</strong> " + customer_email + "</p>" if customer_email else ""}
        <p><strong>Booking ID:</strong> {booking_id}</p>
        <p><strong>Type:</strong> {type_labels.get(consultation_type, consultation_type)}</p>
        <p><strong>Property:</strong> {property_type}</p>
        {"<p><strong>Address:</strong> " + address + "</p>" if address else ""}
        {"<p><strong>Preferred Date:</strong> " + preferred_date + "</p>" if preferred_date else ""}
        {"<p><strong>Message:</strong> " + message + "</p>" if message else ""}
    </div>
    
    <p>Please contact the customer to schedule the consultation.</p>
    """
    
    return send_email(
        NOTIFICATION_EMAIL,
        f"🕉️ New Vastu Booking - {customer_name} | Lhasa Interiors",
        get_email_template(content, "New Vastu Booking")
    )


# ============================================
# ROUTES
# ============================================

@router.post("/book", response_model=dict)
async def book_vastu_consultation(
    booking: VastuBookingCreate,
    request: Request
):
    """
    Book a Vastu consultation or remedy session
    Can be done by both authenticated and guest users
    """
    # Check for authentication (optional)
    current_user = await get_current_user(request)
    user_id = current_user.user_id if current_user else None
    
    booking_id = f"vastu_{uuid.uuid4().hex[:12]}"
    
    booking_doc = {
        "booking_id": booking_id,
        "user_id": user_id,
        "name": booking.name,
        "phone": booking.phone,
        "email": booking.email,
        "consultation_type": booking.consultation_type,
        "property_type": booking.property_type,
        "address": booking.address,
        "preferred_date": booking.preferred_date,
        "preferred_time": booking.preferred_time,
        "message": booking.message,
        "status": "pending",
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.vastu_bookings.insert_one(booking_doc)
    
    # Send email notification to admin
    notify_admin_vastu_booking(
        customer_name=booking.name,
        customer_phone=booking.phone,
        customer_email=booking.email,
        booking_id=booking_id,
        consultation_type=booking.consultation_type,
        property_type=booking.property_type,
        address=booking.address,
        preferred_date=booking.preferred_date,
        message=booking.message
    )
    
    return {
        "message": "Vastu consultation booked successfully! Our team will contact you shortly.",
        "booking_id": booking_id
    }


@router.get("/my-bookings")
async def get_my_vastu_bookings(
    current_user: TokenData = Depends(require_auth)
):
    """
    Get Vastu bookings for current user
    """
    # Get user details
    user = await db.users.find_one({"user_id": current_user.user_id})
    
    # Find bookings by user_id or phone
    query = {
        "$or": [
            {"user_id": current_user.user_id},
            {"phone": user.get("phone")} if user.get("phone") else {"user_id": "none"}
        ]
    }
    
    bookings = await db.vastu_bookings.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    return {"bookings": bookings, "total": len(bookings)}


@router.get("/all")
async def get_all_vastu_bookings(
    status: Optional[str] = None,
    current_user: TokenData = Depends(require_admin)
):
    """
    Get all Vastu bookings (admin only)
    """
    query = {}
    if status:
        query["status"] = status
    
    bookings = await db.vastu_bookings.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"bookings": bookings, "total": len(bookings)}


@router.put("/{booking_id}/status")
async def update_vastu_booking_status(
    booking_id: str,
    status: Literal['pending', 'contacted', 'scheduled', 'completed', 'cancelled'],
    notes: Optional[str] = None,
    current_user: TokenData = Depends(require_admin)
):
    """
    Update Vastu booking status (admin only)
    """
    result = await db.vastu_bookings.update_one(
        {"booking_id": booking_id},
        {"$set": {
            "status": status,
            "admin_notes": notes,
            "updated_at": datetime.now(timezone.utc),
            "updated_by": current_user.user_id
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    return {"message": "Booking status updated", "status": status}


@router.get("/info")
async def get_vastu_info():
    """
    Get Vastu information for display in the app
    """
    return {
        "title": "Vastu Compliant Interiors",
        "tagline": "Harmonize Your Space with Ancient Wisdom",
        "description": "At Lhasa Interiors, we specialize in Vastu-compliant interior design that brings positive energy and prosperity to your home and workplace.",
        "services": [
            {
                "id": "consultation",
                "title": "Vastu Consultation",
                "description": "Expert analysis of your property's Vastu compliance with detailed recommendations",
                "icon": "compass"
            },
            {
                "id": "remedy",
                "title": "Vastu Remedies",
                "description": "Non-structural remedies and solutions to correct Vastu doshas",
                "icon": "leaf"
            },
            {
                "id": "design",
                "title": "Vastu-Based Design",
                "description": "Complete interior design following Vastu principles for prosperity",
                "icon": "home"
            }
        ],
        "benefits": [
            "Improved health and well-being",
            "Enhanced prosperity and wealth",
            "Better relationships and harmony",
            "Positive energy flow",
            "Career growth and success"
        ],
        "why_choose_us": [
            "Certified Vastu consultants",
            "Modern designs with traditional wisdom",
            "Non-structural remedies available",
            "Personalized solutions",
            "Affordable consultation packages"
        ]
    }
