"""
Customer Module - Quotation viewing, approval, and enquiries
Customers can only see their own data
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from pydantic import BaseModel, Field
from typing import Optional, List, Literal
from datetime import datetime, timezone
import uuid
import os
from motor.motor_asyncio import AsyncIOMotorClient
import logging

from routes.auth import require_auth, TokenData

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/customer", tags=["Customer"])

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'test_database')]


# ============================================
# MODELS
# ============================================

class EnquiryCreate(BaseModel):
    quotation_id: str
    message: str
    request_type: Literal['enquiry', 'request_review', 'clarification'] = 'enquiry'


class QuotationApproval(BaseModel):
    quotation_id: str
    unit_number: str
    block: Optional[str] = None
    address: str
    notes: Optional[str] = None


# ============================================
# CUSTOMER QUOTATION ROUTES
# ============================================

@router.get("/my-quotations")
async def get_my_quotations(
    status: Optional[str] = None,
    current_user: TokenData = Depends(require_auth)
):
    """
    Get all quotations for the current customer
    Customers can only see their own quotations
    Workers are NOT allowed to access this endpoint
    """
    # Check if user is customer or admin (not worker)
    user = await db.users.find_one({"user_id": current_user.user_id})
    if user and user.get("role") == "worker":
        raise HTTPException(status_code=403, detail="Workers cannot access customer quotations")
    
    # Find quotations by user_id or by phone/email match
    query = {
        "$or": [
            {"user_id": current_user.user_id},
            {"email": user.get("email")} if user and user.get("email") else {"user_id": "none"},
            {"phone": user.get("phone")} if user and user.get("phone") else {"user_id": "none"}
        ]
    }
    
    if status:
        query["status"] = status
    
    quotations = await db.quotations.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"quotations": quotations, "total": len(quotations)}


@router.get("/quotation/{quotation_id}")
async def get_quotation_details(
    quotation_id: str,
    current_user: TokenData = Depends(require_auth)
):
    """
    Get detailed quotation information
    Customer can only view their own quotations
    """
    quotation = await db.quotations.find_one(
        {"quotation_id": quotation_id},
        {"_id": 0}
    )
    
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    # Verify ownership
    user = await db.users.find_one({"user_id": current_user.user_id})
    is_owner = (
        quotation.get("user_id") == current_user.user_id or
        quotation.get("email") == user.get("email") or
        quotation.get("phone") == user.get("phone")
    )
    
    if not is_owner and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not your quotation")
    
    # Get related enquiries
    enquiries = await db.enquiries.find(
        {"quotation_id": quotation_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    return {
        **quotation,
        "enquiries": enquiries
    }


@router.post("/approve-quotation")
async def approve_quotation(
    approval: QuotationApproval,
    current_user: TokenData = Depends(require_auth)
):
    """
    Customer approves a quotation to initiate project work
    This creates a project automatically
    """
    quotation = await db.quotations.find_one({"quotation_id": approval.quotation_id})
    
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    # Verify ownership
    user = await db.users.find_one({"user_id": current_user.user_id})
    is_owner = (
        quotation.get("user_id") == current_user.user_id or
        quotation.get("email") == user.get("email") or
        quotation.get("phone") == user.get("phone")
    )
    
    if not is_owner:
        raise HTTPException(status_code=403, detail="Not your quotation")
    
    # Check quotation is in approved state (admin approved)
    if quotation.get("status") != "approved":
        raise HTTPException(
            status_code=400, 
            detail="Quotation must be approved by admin first. Current status: " + quotation.get("status", "unknown")
        )
    
    # Create project
    project_id = f"proj_{uuid.uuid4().hex[:12]}"
    
    project_doc = {
        "project_id": project_id,
        "quotation_id": approval.quotation_id,
        "customer_id": current_user.user_id,
        "customer_name": quotation.get("name"),
        "customer_phone": quotation.get("phone"),
        "customer_email": quotation.get("email") or user.get("email"),
        "unit_number": approval.unit_number,
        "block": approval.block,
        "address": approval.address,
        "property_type": quotation.get("property_type"),
        "design_type": quotation.get("design_type"),
        "square_feet": quotation.get("square_feet"),
        "total_amount": quotation.get("final_amount") or quotation.get("total"),
        "status": "pending",
        "worker_ids": [],
        "progress_photos": [],
        "progress_history": [],
        "completion_percentage": 0,
        "notes": approval.notes,
        "created_at": datetime.now(timezone.utc),
        "customer_approved_at": datetime.now(timezone.utc)
    }
    
    await db.projects.insert_one(project_doc)
    
    # Update quotation
    await db.quotations.update_one(
        {"quotation_id": approval.quotation_id},
        {"$set": {
            "status": "project_created",
            "project_id": project_id,
            "customer_approved_at": datetime.now(timezone.utc)
        }}
    )
    
    return {
        "message": "Quotation approved and project created",
        "project_id": project_id,
        "quotation_id": approval.quotation_id
    }


@router.post("/request-review")
async def request_review(
    quotation_id: str,
    message: str,
    current_user: TokenData = Depends(require_auth)
):
    """
    Customer requests a re-review of a quotation
    """
    quotation = await db.quotations.find_one({"quotation_id": quotation_id})
    
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    # Verify ownership
    user = await db.users.find_one({"user_id": current_user.user_id})
    is_owner = (
        quotation.get("user_id") == current_user.user_id or
        quotation.get("email") == user.get("email") or
        quotation.get("phone") == user.get("phone")
    )
    
    if not is_owner:
        raise HTTPException(status_code=403, detail="Not your quotation")
    
    # Create enquiry record
    enquiry_id = f"enq_{uuid.uuid4().hex[:12]}"
    
    enquiry_doc = {
        "enquiry_id": enquiry_id,
        "quotation_id": quotation_id,
        "customer_id": current_user.user_id,
        "customer_name": quotation.get("name"),
        "message": message,
        "request_type": "request_review",
        "status": "pending",
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.enquiries.insert_one(enquiry_doc)
    
    # Update quotation status
    await db.quotations.update_one(
        {"quotation_id": quotation_id},
        {"$set": {
            "status": "under_review",
            "review_requested_at": datetime.now(timezone.utc),
            "review_message": message
        }}
    )
    
    return {
        "message": "Review request submitted",
        "enquiry_id": enquiry_id
    }


@router.post("/enquiry")
async def submit_enquiry(
    enquiry: EnquiryCreate,
    current_user: TokenData = Depends(require_auth)
):
    """
    Submit an enquiry about a quotation
    """
    quotation = await db.quotations.find_one({"quotation_id": enquiry.quotation_id})
    
    if not quotation:
        raise HTTPException(status_code=404, detail="Quotation not found")
    
    # Verify ownership
    user = await db.users.find_one({"user_id": current_user.user_id})
    is_owner = (
        quotation.get("user_id") == current_user.user_id or
        quotation.get("email") == user.get("email") or
        quotation.get("phone") == user.get("phone")
    )
    
    if not is_owner and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not your quotation")
    
    enquiry_id = f"enq_{uuid.uuid4().hex[:12]}"
    
    enquiry_doc = {
        "enquiry_id": enquiry_id,
        "quotation_id": enquiry.quotation_id,
        "customer_id": current_user.user_id,
        "customer_name": user.get("name"),
        "message": enquiry.message,
        "request_type": enquiry.request_type,
        "status": "pending",
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.enquiries.insert_one(enquiry_doc)
    
    return {
        "message": "Enquiry submitted",
        "enquiry_id": enquiry_id
    }


@router.get("/my-projects")
async def get_my_projects(
    status: Optional[str] = None,
    current_user: TokenData = Depends(require_auth)
):
    """
    Get all projects for the current customer
    """
    query = {"customer_id": current_user.user_id}
    
    if status:
        query["status"] = status
    
    projects = await db.projects.find(
        query,
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    return {"projects": projects, "total": len(projects)}


@router.get("/project/{project_id}")
async def get_project_details(
    project_id: str,
    current_user: TokenData = Depends(require_auth)
):
    """
    Get project details with progress photos
    Customer can only view their own projects
    """
    project = await db.projects.find_one(
        {"project_id": project_id},
        {"_id": 0}
    )
    
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Verify ownership
    if project.get("customer_id") != current_user.user_id and current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not your project")
    
    return project


# ============================================
# REVIEW ROUTES
# ============================================

class ReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    review_text: str = Field(..., min_length=10, max_length=1000)
    project_type: Optional[str] = None


@router.post("/reviews")
async def submit_review(
    review: ReviewCreate,
    current_user: TokenData = Depends(require_auth)
):
    """
    Submit a customer review/testimonial.
    Goes into 'pending' status until an admin approves it.
    """
    user = await db.users.find_one({"user_id": current_user.user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    review_id = f"rev_{uuid.uuid4().hex[:12]}"

    review_doc = {
        "review_id": review_id,
        "customer_id": current_user.user_id,
        "customer_name": user.get("name", "Anonymous"),
        "rating": review.rating,
        "review_text": review.review_text,
        "project_type": review.project_type or "General",
        "status": "pending",
        "created_at": datetime.now(timezone.utc),
    }

    await db.reviews.insert_one(review_doc)

    return {
        "message": "Review submitted. It will appear after admin approval.",
        "review_id": review_id,
    }


@router.get("/my-reviews")
async def get_my_reviews(current_user: TokenData = Depends(require_auth)):
    """Get the current user's submitted reviews with their approval status."""
    reviews = await db.reviews.find(
        {"customer_id": current_user.user_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return {"reviews": reviews, "total": len(reviews)}
