"""
Admin Routes for Quotation Management and User Administration
Full CRUD operations with role-based access control
"""

from fastapi import APIRouter, HTTPException, Depends, Request, Query
from pydantic import BaseModel, Field
from typing import Optional, List, Literal
from datetime import datetime, timezone, timedelta
import uuid
import os
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import logging

# Import auth helpers from auth module
from routes.auth import require_admin, require_auth, TokenData

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin", tags=["Admin"])
SUPER_ADMIN_EMAIL = os.environ.get('SUPER_ADMIN_EMAIL', 'sbeauty953@gmail.com').lower()

# MongoDB connection
from database import db


# ============================================
# MODELS
# ============================================

class QuotationUpdate(BaseModel):
    status: Optional[Literal['pending', 'under_review', 'approved', 'rejected', 'completed']] = None
    admin_notes: Optional[str] = None
    adjusted_total: Optional[int] = None
    discount_percent: Optional[float] = None
    final_amount: Optional[int] = None


class QuotationServiceItem(BaseModel):
    label: str
    value: str
    cost: int


class QuotationResponse(BaseModel):
    quotation_id: str
    name: str
    phone: str
    email: Optional[str] = None
    user_id: Optional[str] = None
    mode: str
    property_type: Optional[str] = None
    design_type: Optional[str] = None
    square_feet: Optional[int] = None
    services: List[QuotationServiceItem] = []
    total: int
    adjusted_total: Optional[int] = None
    discount_percent: Optional[float] = None
    final_amount: Optional[int] = None
    status: str = "pending"
    admin_notes: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    purchase_order_url: Optional[str] = None
    created_at: datetime


class UserUpdate(BaseModel):
    role: Optional[Literal['customer', 'worker', 'admin']] = None
    is_active: Optional[bool] = None
    phone: Optional[str] = None
    name: Optional[str] = None


class DashboardStats(BaseModel):
    total_users: int
    total_customers: int
    total_workers: int
    total_admins: int
    total_quotations: int
    pending_quotations: int
    approved_quotations: int
    rejected_quotations: int
    total_consultations: int
    pending_consultations: int
    total_revenue: int
    monthly_quotations: int
    total_leads: int
    new_leads: int


# ============================================
# DASHBOARD STATS
# ============================================

@router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: TokenData = Depends(require_admin)):
    """
    Get admin dashboard statistics
    """
    # Get current month start
    now = datetime.now(timezone.utc)
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # User counts by role
    total_users = await db.users.count_documents({})
    total_customers = await db.users.count_documents({"role": "customer"})
    total_workers = await db.users.count_documents({"role": "worker"})
    total_admins = await db.users.count_documents({"role": "admin"})
    
    # Quotation counts
    total_quotations = await db.quotations.count_documents({})
    pending_quotations = await db.quotations.count_documents({"status": {"$in": ["pending", "under_review"]}})
    approved_quotations = await db.quotations.count_documents({"status": "approved"})
    rejected_quotations = await db.quotations.count_documents({"status": "rejected"})
    
    # Monthly quotations
    monthly_quotations = await db.quotations.count_documents({
        "created_at": {"$gte": month_start}
    })
    
    # Consultation counts
    total_consultations = await db.consultations.count_documents({})
    pending_consultations = await db.consultations.count_documents({"status": "pending"})
    
    # Lead counts
    total_leads = await db.leads.count_documents({})
    new_leads = await db.leads.count_documents({"status": "new"})
    
    # Calculate total revenue (from approved quotations)
    pipeline = [
        {"$match": {"status": "approved"}},
        {"$group": {"_id": None, "total": {"$sum": {"$ifNull": ["$final_amount", "$total"]}}}}
    ]
    revenue_result = await db.quotations.aggregate(pipeline).to_list(1)
    total_revenue = revenue_result[0]["total"] if revenue_result else 0
    
    return DashboardStats(
        total_users=total_users,
        total_customers=total_customers,
        total_workers=total_workers,
        total_admins=total_admins,
        total_quotations=total_quotations,
        pending_quotations=pending_quotations,
        approved_quotations=approved_quotations,
        rejected_quotations=rejected_quotations,
        total_consultations=total_consultations,
        pending_consultations=pending_consultations,
        total_revenue=total_revenue,
        monthly_quotations=monthly_quotations,
        total_leads=total_leads,
        new_leads=new_leads
    )


# ============================================
# LEADS MANAGEMENT
# ============================================

@router.post("/leads")
async def save_lead(request: Request):
    """
    Save a lead when someone verifies their phone on the quotation calculator.
    Called from the frontend - no auth required (public endpoint).
    """
    body = await request.json()
    name = body.get("name", "").strip()
    phone = body.get("phone", "").strip()

    if not name or not phone:
        raise HTTPException(status_code=400, detail="Name and phone are required")

    # Check if lead with same phone already exists today
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    existing = await db.leads.find_one({
        "phone": phone,
        "created_at": {"$gte": today_start}
    })

    if existing:
        # Update existing lead
        update_fields = {"name": name, "updated_at": datetime.now(timezone.utc)}
        if body.get("quotation_submitted"):
            update_fields["quotation_submitted"] = True
            update_fields["status"] = "converted"
        await db.leads.update_one(
            {"_id": existing["_id"]},
            {"$set": update_fields}
        )
        return {"message": "Lead updated", "lead_id": existing.get("lead_id", str(existing["_id"]))}

    lead_id = f"lead_{uuid.uuid4().hex[:12]}"
    lead_doc = {
        "lead_id": lead_id,
        "name": name,
        "phone": phone,
        "source": "quotation_calculator",
        "status": "new",
        "quotation_submitted": False,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    await db.leads.insert_one(lead_doc)
    return {"message": "Lead saved", "lead_id": lead_id}


@router.get("/leads")
async def list_leads(
    status: Optional[str] = None,
    sort_order: str = "desc",
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    current_user: TokenData = Depends(require_admin)
):
    """
    List all leads (admin only)
    """
    query = {}
    if status and status != "all":
        query["status"] = status

    sort_dir = -1 if sort_order == "desc" else 1
    cursor = db.leads.find(query, {"_id": 0}).sort("created_at", sort_dir).skip(skip).limit(limit)
    leads = await cursor.to_list(limit)
    total = await db.leads.count_documents(query)

    return {"leads": leads, "total": total}


@router.put("/leads/{lead_id}/status")
async def update_lead_status(
    lead_id: str,
    request: Request,
    current_user: TokenData = Depends(require_admin)
):
    """
    Update lead status (admin only)
    """
    body = await request.json()
    new_status = body.get("status", "contacted")
    notes = body.get("notes", "")

    result = await db.leads.update_one(
        {"lead_id": lead_id},
        {"$set": {
            "status": new_status,
            "admin_notes": notes,
            "updated_by": current_user.user_id,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")

    return {"message": "Lead status updated", "status": new_status}


# ============================================
# QUOTATION MANAGEMENT
# ============================================

@router.get("/quotations")
async def list_quotations(
    status: Optional[str] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    search: Optional[str] = None,
    current_user: TokenData = Depends(require_admin)
):
    """
    List all quotations with filtering and pagination
    """
    query = {}
    
    # Filter by status
    if status:
        query["status"] = status
    
    # Search by name or phone
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}}
        ]
    
    # Sort direction
    sort_dir = -1 if sort_order == "desc" else 1
    
    # Execute query
    cursor = db.quotations.find(query, {"_id": 0})
    cursor = cursor.sort(sort_by, sort_dir).skip(skip).limit(limit)
    
    quotations = await cursor.to_list(limit)
    total = await db.quotations.count_documents(query)
    
    return {
        "quotations": quotations,
        "total": total,
        "limit": limit,
        "skip": skip
    }


@router.get("/quotations/{quotation_id}")
async def get_quotation(
    quotation_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """
    Get single quotation details
    """
    quotation = await db.quotations.find_one(
        {"quotation_id": quotation_id},
        {"_id": 0}
    )
    
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    return quotation


@router.put("/quotations/{quotation_id}")
async def update_quotation(
    quotation_id: str,
    update_data: QuotationUpdate,
    current_user: TokenData = Depends(require_admin)
):
    """
    Update quotation (adjust amount, change status, add notes)
    """
    # Get existing quotation
    quotation = await db.quotations.find_one({"quotation_id": quotation_id})
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    # Build update
    update_dict = {"updated_at": datetime.now(timezone.utc)}
    
    if update_data.status:
        update_dict["status"] = update_data.status
        if update_data.status in ["approved", "rejected"]:
            update_dict["reviewed_by"] = current_user.user_id
            update_dict["reviewed_at"] = datetime.now(timezone.utc)
    
    if update_data.admin_notes is not None:
        update_dict["admin_notes"] = update_data.admin_notes
    
    if update_data.adjusted_total is not None:
        update_dict["adjusted_total"] = update_data.adjusted_total
    
    if update_data.discount_percent is not None:
        update_dict["discount_percent"] = update_data.discount_percent
    
    if update_data.final_amount is not None:
        update_dict["final_amount"] = update_data.final_amount
    elif update_data.adjusted_total is not None:
        # Calculate final amount with discount if applicable
        adjusted = update_data.adjusted_total
        discount = update_data.discount_percent or quotation.get("discount_percent", 0)
        update_dict["final_amount"] = int(adjusted * (1 - discount / 100))
    elif update_data.discount_percent is not None:
        # Apply new discount to existing total
        base = quotation.get("adjusted_total") or quotation["total"]
        update_dict["final_amount"] = int(base * (1 - update_data.discount_percent / 100))
    
    # Update in database
    await db.quotations.update_one(
        {"quotation_id": quotation_id},
        {"$set": update_dict}
    )
    
    # Return updated quotation
    updated = await db.quotations.find_one(
        {"quotation_id": quotation_id},
        {"_id": 0}
    )
    
    return updated


@router.post("/quotations/{quotation_id}/approve")
async def approve_quotation(
    quotation_id: str,
    final_amount: Optional[int] = None,
    admin_notes: Optional[str] = None,
    current_user: TokenData = Depends(require_admin)
):
    """
    Quick approve a quotation
    """
    quotation = await db.quotations.find_one({"quotation_id": quotation_id})
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    update_dict = {
        "status": "approved",
        "reviewed_by": current_user.user_id,
        "reviewed_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    if final_amount:
        update_dict["final_amount"] = final_amount
    elif not quotation.get("final_amount"):
        update_dict["final_amount"] = quotation.get("adjusted_total") or quotation["total"]
    
    if admin_notes:
        update_dict["admin_notes"] = admin_notes
    
    await db.quotations.update_one(
        {"quotation_id": quotation_id},
        {"$set": update_dict}
    )
    
    return {"message": "Quotation approved", "quotation_id": quotation_id}


@router.post("/quotations/{quotation_id}/reject")
async def reject_quotation(
    quotation_id: str,
    reason: str = "",
    current_user: TokenData = Depends(require_admin)
):
    """
    Quick reject a quotation
    """
    quotation = await db.quotations.find_one({"quotation_id": quotation_id})
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    await db.quotations.update_one(
        {"quotation_id": quotation_id},
        {"$set": {
            "status": "rejected",
            "admin_notes": reason or quotation.get("admin_notes", ""),
            "reviewed_by": current_user.user_id,
            "reviewed_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    return {"message": "Quotation rejected", "quotation_id": quotation_id}


# ============================================
# USER MANAGEMENT
# ============================================

@router.get("/users")
async def list_users(
    role: Optional[str] = None,
    is_active: Optional[bool] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    search: Optional[str] = None,
    current_user: TokenData = Depends(require_admin)
):
    """
    List all users with filtering and pagination
    """
    query = {}
    
    if role:
        query["role"] = role
    
    if is_active is not None:
        query["is_active"] = is_active
    
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}}
        ]
    
    sort_dir = -1 if sort_order == "desc" else 1
    
    cursor = db.users.find(query, {"_id": 0, "password_hash": 0})
    cursor = cursor.sort(sort_by, sort_dir).skip(skip).limit(limit)
    
    users = await cursor.to_list(limit)
    total = await db.users.count_documents(query)
    
    return {
        "users": users,
        "total": total,
        "limit": limit,
        "skip": skip
    }


@router.get("/users/{user_id}")
async def get_user(
    user_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """
    Get single user details
    """
    user = await db.users.find_one(
        {"user_id": user_id},
        {"_id": 0, "password_hash": 0}
    )
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get user's quotation history
    quotations = await db.quotations.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(10)
    
    # Get user's consultation history
    consultations = await db.consultations.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(10)
    
    return {
        **user,
        "recent_quotations": quotations,
        "recent_consultations": consultations
    }


@router.put("/users/{user_id}")
async def update_user(
    user_id: str,
    update_data: UserUpdate,
    current_user: TokenData = Depends(require_admin)
):
    """
    Update user details (role, active status, etc.)
    """
    # Prevent self-demotion
    if user_id == current_user.user_id and update_data.role and update_data.role != "admin":
        raise HTTPException(status_code=400, detail="Cannot change your own admin role")
    
    user = await db.users.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.get("is_super_admin", False):
        raise HTTPException(status_code=403, detail="Super admin account cannot be modified")

    if update_data.role == "admin" and not current_user.is_super_admin:
        raise HTTPException(status_code=403, detail="Only super admin can assign admin role")

    if user.get("role") == "admin" and not current_user.is_super_admin:
        raise HTTPException(status_code=403, detail="Only super admin can modify admin accounts")
    
    update_dict = {"updated_at": datetime.now(timezone.utc)}
    
    if update_data.role is not None:
        update_dict["role"] = update_data.role
        update_dict["is_super_admin"] = user.get("email", "").lower() == SUPER_ADMIN_EMAIL and update_data.role == "admin"
    
    if update_data.is_active is not None:
        update_dict["is_active"] = update_data.is_active
    
    if update_data.phone is not None:
        update_dict["phone"] = update_data.phone
    
    if update_data.name is not None:
        update_dict["name"] = update_data.name
    
    await db.users.update_one(
        {"user_id": user_id},
        {"$set": update_dict}
    )
    
    updated_user = await db.users.find_one(
        {"user_id": user_id},
        {"_id": 0, "password_hash": 0}
    )
    
    return updated_user


@router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """
    Delete a user permanently
    """
    if user_id == current_user.user_id:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    user = await db.users.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.get("is_super_admin", False):
        raise HTTPException(status_code=403, detail="Super admin account cannot be deleted")

    if user.get("role") == "admin" and not current_user.is_super_admin:
        raise HTTPException(status_code=403, detail="Only super admin can delete admin accounts")
    
    await db.users.delete_one({"user_id": user_id})
    
    return {"message": "User deleted", "user_id": user_id}


# ============================================
# CONSULTATION MANAGEMENT
# ============================================

@router.get("/consultations")
async def list_consultations(
    status: Optional[str] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    limit: int = Query(default=50, le=100),
    skip: int = 0,
    current_user: TokenData = Depends(require_admin)
):
    """
    List all consultations with filtering
    """
    query = {}
    if status:
        query["status"] = status
    
    sort_dir = -1 if sort_order == "desc" else 1
    
    cursor = db.consultations.find(query, {"_id": 0})
    cursor = cursor.sort(sort_by, sort_dir).skip(skip).limit(limit)
    
    consultations = await cursor.to_list(limit)
    total = await db.consultations.count_documents(query)
    
    return {
        "consultations": consultations,
        "total": total,
        "limit": limit,
        "skip": skip
    }


@router.put("/consultations/{consultation_id}/status")
async def update_consultation_status(
    consultation_id: str,
    status: Literal['pending', 'contacted', 'scheduled', 'completed', 'cancelled'],
    notes: Optional[str] = None,
    current_user: TokenData = Depends(require_admin)
):
    """
    Update consultation status
    """
    result = await db.consultations.update_one(
        {"consultation_id": consultation_id},
        {"$set": {
            "status": status,
            "admin_notes": notes,
            "updated_by": current_user.user_id,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Consultation not found")
    
    return {"message": "Consultation status updated", "status": status}


# ============================================
# REVIEW MANAGEMENT
# ============================================

@router.get("/reviews")
async def get_all_reviews(
    status: Optional[str] = None,
    current_user: TokenData = Depends(require_admin)
):
    """Get all customer reviews with optional status filter (pending/approved/rejected)."""
    query = {}
    if status:
        query["status"] = status

    reviews = await db.reviews.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    total = await db.reviews.count_documents(query)
    return {"reviews": reviews, "total": total}


@router.put("/reviews/{review_id}/approve")
async def approve_review(
    review_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Approve a review so it becomes publicly visible."""
    result = await db.reviews.update_one(
        {"review_id": review_id},
        {"$set": {
            "status": "approved",
            "approved_by": current_user.user_id,
            "approved_at": datetime.now(timezone.utc)
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    return {"message": "Review approved"}


@router.put("/reviews/{review_id}/reject")
async def reject_review(
    review_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Reject a review so it does not appear publicly."""
    result = await db.reviews.update_one(
        {"review_id": review_id},
        {"$set": {
            "status": "rejected",
            "rejected_by": current_user.user_id,
            "rejected_at": datetime.now(timezone.utc)
        }}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    return {"message": "Review rejected"}


@router.delete("/reviews/{review_id}")
async def delete_review(
    review_id: str,
    current_user: TokenData = Depends(require_admin)
):
    """Permanently delete a review."""
    result = await db.reviews.delete_one({"review_id": review_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Review not found")
    return {"message": "Review deleted"}
