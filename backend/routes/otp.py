"""
OTP Service for Password Reset and Phone Verification
Supports Email OTP (SMS can be added later with an SMS provider)
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime, timezone, timedelta
import random
import string
import os
from motor.motor_asyncio import AsyncIOMotorClient
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import ssl
import logging
import bcrypt

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/otp", tags=["OTP"])

# MongoDB connection
from database import db

# SMTP Configuration
SMTP_HOST = os.getenv('SMTP_HOST', 'smtp.hostinger.com')
SMTP_PORT = int(os.getenv('SMTP_PORT', 465))
SMTP_USER = os.getenv('SMTP_USER', '')
SMTP_PASSWORD = os.getenv('SMTP_PASSWORD', '')

# OTP Configuration
OTP_LENGTH = 6
OTP_EXPIRY_MINUTES = 10
MAX_OTP_ATTEMPTS = 3
OTP_COOLDOWN_MINUTES = 1  # Time between OTP requests


# ============================================
# MODELS
# ============================================

class SendOTPRequest(BaseModel):
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    purpose: str = "password_reset"  # password_reset, phone_verification, registration


class VerifyOTPRequest(BaseModel):
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    otp: str
    purpose: str = "password_reset"


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp: str
    new_password: str


# ============================================
# HELPER FUNCTIONS
# ============================================

def generate_otp(length: int = OTP_LENGTH) -> str:
    """Generate a random numeric OTP"""
    return ''.join(random.choices(string.digits, k=length))


def hash_password(password: str) -> str:
    """Hash password using bcrypt"""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')


async def send_otp_email(to_email: str, otp: str, purpose: str) -> bool:
    """Send OTP via email"""
    if not SMTP_USER or not SMTP_PASSWORD:
        logger.warning("Email credentials not configured")
        return False
    
    subject_map = {
        "password_reset": "Password Reset OTP - Lhasa Interiors",
        "phone_verification": "Phone Verification OTP - Lhasa Interiors",
        "registration": "Registration OTP - Lhasa Interiors"
    }
    
    subject = subject_map.get(purpose, "Your OTP - Lhasa Interiors")
    
    html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
            .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
            .header {{ background: linear-gradient(135deg, #7B2D8E, #9B4DB8); color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
            .content {{ background: #f9f9f9; padding: 30px; border: 1px solid #ddd; }}
            .otp-box {{ background: #7B2D8E; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0; }}
            .footer {{ background: #333; color: #fff; padding: 15px; text-align: center; border-radius: 0 0 8px 8px; font-size: 12px; }}
            .warning {{ color: #F44336; font-size: 12px; margin-top: 15px; }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1 style="margin: 0;">Lhasa Interiors</h1>
                <p style="margin: 10px 0 0;">Transforming Spaces, Creating Memories</p>
            </div>
            <div class="content">
                <h2>Your One-Time Password (OTP)</h2>
                <p>Use the following OTP to complete your {purpose.replace('_', ' ')}:</p>
                <div class="otp-box">{otp}</div>
                <p><strong>This OTP is valid for {OTP_EXPIRY_MINUTES} minutes.</strong></p>
                <p class="warning">If you didn't request this OTP, please ignore this email or contact support if you have concerns.</p>
            </div>
            <div class="footer">
                <p>This is an automated message from Lhasa Interiors App</p>
                <p>Do not share this OTP with anyone</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    try:
        msg = MIMEMultipart('alternative')
        msg['Subject'] = subject
        msg['From'] = SMTP_USER
        msg['To'] = to_email
        
        html_part = MIMEText(html_body, 'html')
        msg.attach(html_part)
        
        context = ssl.create_default_context()
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, context=context) as server:
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(SMTP_USER, to_email, msg.as_string())
        
        logger.info(f"OTP email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send OTP email: {e}")
        return False


# ============================================
# ROUTES
# ============================================

@router.post("/send")
async def send_otp(request: SendOTPRequest):
    """
    Send OTP to email or phone
    Rate limited to prevent abuse
    """
    identifier = request.email or request.phone
    if not identifier:
        raise HTTPException(status_code=400, detail="Email or phone required")
    
    # Check for existing user (for password reset)
    if request.purpose == "password_reset":
        user = await db.users.find_one({"email": request.email})
        if not user:
            raise HTTPException(status_code=404, detail="No account found with this email")
    
    # Check cooldown (rate limiting)
    recent_otp = await db.otps.find_one({
        "identifier": identifier,
        "created_at": {"$gte": datetime.now(timezone.utc) - timedelta(minutes=OTP_COOLDOWN_MINUTES)}
    })
    
    if recent_otp:
        raise HTTPException(
            status_code=429, 
            detail=f"Please wait {OTP_COOLDOWN_MINUTES} minute(s) before requesting a new OTP"
        )
    
    # Generate OTP
    otp = generate_otp()
    
    # Store OTP in database
    otp_doc = {
        "identifier": identifier,
        "otp": otp,
        "purpose": request.purpose,
        "attempts": 0,
        "verified": False,
        "created_at": datetime.now(timezone.utc),
        "expires_at": datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRY_MINUTES)
    }
    
    # Remove old OTPs for this identifier and purpose
    await db.otps.delete_many({
        "identifier": identifier,
        "purpose": request.purpose
    })
    
    await db.otps.insert_one(otp_doc)
    
    # Send OTP via email
    if request.email:
        success = await send_otp_email(request.email, otp, request.purpose)
        if not success:
            # For development, return OTP in response if email fails
            # Remove this in production!
            return {
                "message": "OTP generated (email delivery failed - check SMTP settings)",
                "otp_for_testing": otp,  # REMOVE IN PRODUCTION
                "expires_in_minutes": OTP_EXPIRY_MINUTES
            }
    
    # Phone-based OTP: no SMS provider configured yet
    if request.phone and not request.email:
        return {
            "message": "OTP generated (no SMS provider configured)",
            "otp_for_testing": otp,
            "expires_in_minutes": OTP_EXPIRY_MINUTES
        }

    return {
        "message": f"OTP sent to {identifier}",
        "expires_in_minutes": OTP_EXPIRY_MINUTES
    }


@router.post("/verify")
async def verify_otp(request: VerifyOTPRequest):
    """
    Verify OTP
    Returns verification token on success
    """
    identifier = request.email or request.phone
    if not identifier:
        raise HTTPException(status_code=400, detail="Email or phone required")
    
    # Find OTP
    otp_doc = await db.otps.find_one({
        "identifier": identifier,
        "purpose": request.purpose,
        "verified": False
    })
    
    if not otp_doc:
        raise HTTPException(status_code=400, detail="No pending OTP found. Please request a new one.")
    
    # Check expiry
    if datetime.now(timezone.utc) > otp_doc["expires_at"].replace(tzinfo=timezone.utc):
        await db.otps.delete_one({"_id": otp_doc["_id"]})
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new one.")
    
    # Check attempts
    if otp_doc["attempts"] >= MAX_OTP_ATTEMPTS:
        await db.otps.delete_one({"_id": otp_doc["_id"]})
        raise HTTPException(status_code=400, detail="Too many failed attempts. Please request a new OTP.")
    
    # Verify OTP
    if otp_doc["otp"] != request.otp:
        await db.otps.update_one(
            {"_id": otp_doc["_id"]},
            {"$inc": {"attempts": 1}}
        )
        remaining = MAX_OTP_ATTEMPTS - otp_doc["attempts"] - 1
        raise HTTPException(
            status_code=400, 
            detail=f"Invalid OTP. {remaining} attempt(s) remaining."
        )
    
    # Mark as verified
    await db.otps.update_one(
        {"_id": otp_doc["_id"]},
        {"$set": {"verified": True, "verified_at": datetime.now(timezone.utc)}}
    )
    
    return {
        "message": "OTP verified successfully",
        "verified": True,
        "identifier": identifier
    }


@router.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):
    """
    Reset password after OTP verification
    """
    # Verify OTP first
    otp_doc = await db.otps.find_one({
        "identifier": request.email,
        "purpose": "password_reset",
        "verified": True
    })
    
    if not otp_doc:
        raise HTTPException(status_code=400, detail="Please verify OTP first")
    
    # Check OTP verification is recent (within 10 minutes)
    verified_at = otp_doc.get("verified_at", otp_doc["created_at"])
    if isinstance(verified_at, datetime):
        if verified_at.tzinfo is None:
            verified_at = verified_at.replace(tzinfo=timezone.utc)
    
    if datetime.now(timezone.utc) - verified_at > timedelta(minutes=10):
        await db.otps.delete_one({"_id": otp_doc["_id"]})
        raise HTTPException(status_code=400, detail="OTP verification expired. Please start over.")
    
    # Update password
    password_hash = hash_password(request.new_password)
    
    result = await db.users.update_one(
        {"email": request.email},
        {"$set": {
            "password_hash": password_hash,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Delete used OTP
    await db.otps.delete_one({"_id": otp_doc["_id"]})
    
    return {"message": "Password reset successfully"}
