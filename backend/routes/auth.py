"""
Role-based Authentication Routes for Lhasa Interiors
Supports Customer, Worker, and Admin roles with JWT authentication
"""

from fastapi import APIRouter, HTTPException, Depends, Request, Response
from pydantic import BaseModel, EmailStr, Field
from typing import Optional, Literal
from datetime import datetime, timezone, timedelta
import uuid
import bcrypt
import jwt
import os
import random
import string
import httpx
from motor.motor_asyncio import AsyncIOMotorClient
from services.email_notifications import send_email, get_email_template

# JWT Configuration
JWT_SECRET = os.getenv('JWT_SECRET', 'lhasa-interiors-super-secure-secret-key-2024-v2')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days
SUPER_ADMIN_EMAIL = os.getenv('SUPER_ADMIN_EMAIL', 'sbeauty953@gmail.com').lower()

router = APIRouter(prefix="/auth", tags=["Authentication"])

# Get database reference
from database import db


# ============================================
# MODELS
# ============================================

class UserRegister(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(..., min_length=6)
    phone: str = Field(..., min_length=10, max_length=15)
    role: Literal['customer', 'worker', 'admin'] = 'customer'
    # Address fields for customers
    unit_number: Optional[str] = None
    block: Optional[str] = None
    location: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    user_id: str
    name: str
    email: str
    phone: str
    role: str
    is_super_admin: bool = False
    picture: Optional[str] = None
    unit_number: Optional[str] = None
    block: Optional[str] = None
    location: Optional[str] = None
    created_at: datetime


class AuthResponse(BaseModel):
    user: UserResponse
    token: str
    message: str


class TokenData(BaseModel):
    user_id: str
    email: str
    role: str
    is_super_admin: bool = False


class GoogleAuthRequest(BaseModel):
    access_token: str


class VerifyEmailRequest(BaseModel):
    email: EmailStr
    otp: str


class ResendVerificationRequest(BaseModel):
    email: EmailStr


# ============================================
# HELPER FUNCTIONS
# ============================================

def hash_password(password: str) -> str:
    """Hash password using bcrypt"""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode('utf-8'), salt)
    return hashed.decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))


def is_super_admin_user(email: str, role: str) -> bool:
    return email.lower() == SUPER_ADMIN_EMAIL and role == 'admin'


def create_jwt_token(user_id: str, email: str, role: str, is_super_admin: bool = False) -> str:
    """Create JWT token for user"""
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        'user_id': user_id,
        'email': email,
        'role': role,
        'is_super_admin': is_super_admin,
        'exp': expiration,
        'iat': datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def decode_jwt_token(token: str) -> TokenData:
    """Decode and verify JWT token"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return TokenData(
            user_id=payload['user_id'],
            email=payload['email'],
            role=payload['role'],
            is_super_admin=payload.get('is_super_admin', False)
        )
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def get_current_user(request: Request) -> Optional[TokenData]:
    """Extract and verify user from Authorization header"""
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    
    token = auth_header.replace("Bearer ", "")
    return decode_jwt_token(token)


async def require_auth(request: Request) -> TokenData:
    """Require authentication - raises 401 if not authenticated"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


async def require_admin(request: Request) -> TokenData:
    """Require admin role"""
    user = await require_auth(request)
    if user.role != 'admin':
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


async def require_super_admin(request: Request) -> TokenData:
    """Require super admin privileges"""
    user = await require_admin(request)
    if not user.is_super_admin:
        raise HTTPException(status_code=403, detail="Super admin access required")
    return user


async def require_worker_or_admin(request: Request) -> TokenData:
    """Require worker or admin role"""
    user = await require_auth(request)
    if user.role not in ['worker', 'admin']:
        raise HTTPException(status_code=403, detail="Worker or admin access required")
    return user


# ============================================
# ROUTES
# ============================================

@router.post("/register")
async def register(user_data: UserRegister):
    """
    Register a new user with email/password
    Default role is 'customer', but can specify 'worker' or 'admin'
    """
    normalized_email = str(user_data.email).strip().lower()

    # Check if email already exists
    existing_user = await db.users.find_one({"email": normalized_email})
    if existing_user:
        # Allow re-registration if email was never verified
        if not existing_user.get("email_verified", False):
            await db.users.delete_one({"email": normalized_email})
            await db.otps.delete_many({"identifier": normalized_email, "purpose": "email_verification"})
        else:
            raise HTTPException(status_code=400, detail="Email already registered. Please try with a new email.")
    
    # Generate user ID
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    
    # Hash password
    password_hash = hash_password(user_data.password)
    
    # Create user document
    user_doc = {
        "user_id": user_id,
        "name": user_data.name,
        "email": normalized_email,
        "password_hash": password_hash,
        "phone": user_data.phone,
        "role": user_data.role,
        "is_super_admin": False,
        "picture": None,
        "unit_number": user_data.unit_number,
        "block": user_data.block,
        "location": user_data.location,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    user_doc["email_verified"] = False
    await db.users.insert_one(user_doc)
    
    # Generate 6-digit OTP for email verification
    otp = ''.join(random.choices(string.digits, k=6))
    otp_doc = {
        "identifier": normalized_email,
        "otp": otp,
        "purpose": "email_verification",
        "attempts": 0,
        "verified": False,
        "created_at": datetime.now(timezone.utc),
        "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10)
    }
    await db.otps.delete_many({"identifier": normalized_email, "purpose": "email_verification"})
    await db.otps.insert_one(otp_doc)
    
    # Send verification email
    try:
        email_content = f"""
        <h2>Verify Your Email</h2>
        <p>Dear {user_data.name},</p>
        <p>Thank you for registering with Lhasa Interiors! Please use the OTP below to verify your email address:</p>
        <div style="background: #7B2D8E; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">{otp}</div>
        <p><strong>This OTP is valid for 10 minutes.</strong></p>
        <p>If you didn't create this account, please ignore this email.</p>
        """
        html_body = get_email_template(email_content, "Email Verification")
        send_email(normalized_email, "Verify Your Email - Lhasa Interiors", html_body)
    except Exception as e:
        print(f"Email sending failed (registration still successful): {e}")
    
    return {
        "message": "Registration successful. Please verify your email.",
        "email": normalized_email,
        "requires_verification": True
    }


@router.post("/login", response_model=AuthResponse)
async def login(credentials: UserLogin):
    """
    Login with email/password
    Returns JWT token and user data
    """
    normalized_email = str(credentials.email).strip().lower()

    # Find user by email
    user_doc = await db.users.find_one({"email": normalized_email})
    
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Check if user has password_hash (might be Google-only user)
    if "password_hash" not in user_doc or not user_doc["password_hash"]:
        raise HTTPException(
            status_code=401, 
            detail="This account uses Google Sign-In. Please sign in with Google."
        )
    
    # Verify password
    if not verify_password(credentials.password, user_doc["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Check email verification (skip for users registered before verification was added)
    if "email_verified" in user_doc and not user_doc["email_verified"]:
        raise HTTPException(status_code=403, detail="Please verify your email before logging in")

    is_super_admin = user_doc.get("is_super_admin", False) or is_super_admin_user(
        user_doc["email"],
        user_doc.get("role", "customer")
    )
    if user_doc.get("is_super_admin") != is_super_admin:
        await db.users.update_one(
            {"user_id": user_doc["user_id"]},
            {"$set": {"is_super_admin": is_super_admin, "updated_at": datetime.now(timezone.utc)}}
        )
        user_doc["is_super_admin"] = is_super_admin
    
    # Create JWT token
    token = create_jwt_token(
        user_doc["user_id"],
        user_doc["email"],
        user_doc.get("role", "customer"),
        user_doc.get("is_super_admin", False)
    )
    
    # Return user data
    user_response = UserResponse(
        user_id=user_doc["user_id"],
        name=user_doc["name"],
        email=user_doc["email"],
        phone=user_doc.get("phone", ""),
        role=user_doc.get("role", "customer"),
        is_super_admin=user_doc.get("is_super_admin", False),
        picture=user_doc.get("picture"),
        unit_number=user_doc.get("unit_number"),
        block=user_doc.get("block"),
        location=user_doc.get("location"),
        created_at=user_doc.get("created_at", datetime.now(timezone.utc))
    )
    
    return AuthResponse(
        user=user_response,
        token=token,
        message="Login successful"
    )


@router.post("/verify-email")
async def verify_email(data: VerifyEmailRequest):
    """
    Verify email with OTP after registration.
    Returns JWT token on success.
    """
    normalized_email = str(data.email).strip().lower()

    # Find OTP
    otp_doc = await db.otps.find_one({
        "identifier": normalized_email,
        "purpose": "email_verification",
        "verified": False
    })
    
    if not otp_doc:
        raise HTTPException(status_code=400, detail="No pending verification found. Please register again.")
    
    # Check expiry
    if datetime.now(timezone.utc) > otp_doc["expires_at"].replace(tzinfo=timezone.utc):
        await db.otps.delete_one({"_id": otp_doc["_id"]})
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new one.")
    
    # Check attempts
    if otp_doc["attempts"] >= 3:
        await db.otps.delete_one({"_id": otp_doc["_id"]})
        raise HTTPException(status_code=400, detail="Too many failed attempts. Please request a new OTP.")
    
    # Verify OTP
    if otp_doc["otp"] != data.otp:
        await db.otps.update_one(
            {"_id": otp_doc["_id"]},
            {"$inc": {"attempts": 1}}
        )
        remaining = 3 - otp_doc["attempts"] - 1
        raise HTTPException(status_code=400, detail=f"Invalid OTP. {remaining} attempt(s) remaining.")
    
    # Mark OTP as verified
    await db.otps.update_one(
        {"_id": otp_doc["_id"]},
        {"$set": {"verified": True}}
    )
    
    # Mark user as email verified
    await db.users.update_one(
        {"email": normalized_email},
        {"$set": {"email_verified": True, "updated_at": datetime.now(timezone.utc)}}
    )
    
    # Get user and return JWT
    user_doc = await db.users.find_one({"email": normalized_email})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")

    is_super_admin = user_doc.get("is_super_admin", False) or is_super_admin_user(
        user_doc["email"],
        user_doc.get("role", "customer")
    )
    if user_doc.get("is_super_admin") != is_super_admin:
        await db.users.update_one(
            {"user_id": user_doc["user_id"]},
            {"$set": {"is_super_admin": is_super_admin, "updated_at": datetime.now(timezone.utc)}}
        )
        user_doc["is_super_admin"] = is_super_admin

    token = create_jwt_token(
        user_doc["user_id"],
        user_doc["email"],
        user_doc.get("role", "customer"),
        user_doc.get("is_super_admin", False)
    )
    
    user_response = UserResponse(
        user_id=user_doc["user_id"],
        name=user_doc["name"],
        email=user_doc["email"],
        phone=user_doc.get("phone", ""),
        role=user_doc.get("role", "customer"),
        is_super_admin=user_doc.get("is_super_admin", False),
        picture=user_doc.get("picture"),
        unit_number=user_doc.get("unit_number"),
        block=user_doc.get("block"),
        location=user_doc.get("location"),
        created_at=user_doc.get("created_at", datetime.now(timezone.utc))
    )
    
    return AuthResponse(
        user=user_response,
        token=token,
        message="Email verified successfully"
    )


@router.post("/resend-verification")
async def resend_verification(data: ResendVerificationRequest):
    """
    Resend email verification OTP
    """
    normalized_email = str(data.email).strip().lower()

    user_doc = await db.users.find_one({"email": normalized_email})
    if not user_doc:
        raise HTTPException(status_code=404, detail="No account found with this email")
    
    if user_doc.get("email_verified", False):
        raise HTTPException(status_code=400, detail="Email is already verified")
    
    # Rate limiting
    recent_otp = await db.otps.find_one({
        "identifier": normalized_email,
        "purpose": "email_verification",
        "created_at": {"$gte": datetime.now(timezone.utc) - timedelta(minutes=1)}
    })
    if recent_otp:
        raise HTTPException(status_code=429, detail="Please wait 1 minute before requesting a new OTP")
    
    # Generate new OTP
    otp = ''.join(random.choices(string.digits, k=6))
    otp_doc = {
        "identifier": normalized_email,
        "otp": otp,
        "purpose": "email_verification",
        "attempts": 0,
        "verified": False,
        "created_at": datetime.now(timezone.utc),
        "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10)
    }
    await db.otps.delete_many({"identifier": normalized_email, "purpose": "email_verification"})
    await db.otps.insert_one(otp_doc)
    
    # Send email
    email_content = f"""
    <h2>Verify Your Email</h2>
    <p>Dear {user_doc['name']},</p>
    <p>Here is your new verification OTP:</p>
    <div style="background: #7B2D8E; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 20px; text-align: center; border-radius: 8px; margin: 20px 0;">{otp}</div>
    <p><strong>This OTP is valid for 10 minutes.</strong></p>
    """
    html_body = get_email_template(email_content, "Email Verification")
    send_email(normalized_email, "Verify Your Email - Lhasa Interiors", html_body)
    
    return {"message": "Verification OTP sent to your email"}


@router.post("/google", response_model=AuthResponse)
async def google_auth(data: GoogleAuthRequest):
    """
    Authenticate with Google OAuth access token.
    Fetches user info from Google, creates account if new, and returns JWT.
    """
    # Verify access token by fetching user info from Google
    async with httpx.AsyncClient() as client_http:
        resp = await client_http.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {data.access_token}"}
        )
    
    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid Google access token")
    
    google_user = resp.json()
    google_email = google_user.get("email")
    google_name = google_user.get("name", "")
    google_picture = google_user.get("picture")
    
    if not google_email:
        raise HTTPException(status_code=400, detail="Could not get email from Google")
    
    # Check if user already exists
    user_doc = await db.users.find_one({"email": google_email})
    
    if user_doc:
        # Existing user - update picture if available
        if google_picture and user_doc.get("picture") != google_picture:
            await db.users.update_one(
                {"email": google_email},
                {"$set": {"picture": google_picture, "updated_at": datetime.now(timezone.utc)}}
            )
            user_doc["picture"] = google_picture
    else:
        # New user - create account
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user_doc = {
            "user_id": user_id,
            "name": google_name,
            "email": google_email,
            "password_hash": None,
            "phone": "",
            "role": "customer",
            "is_super_admin": False,
            "picture": google_picture,
            "unit_number": None,
            "block": None,
            "location": None,
            "auth_provider": "google",
            "email_verified": True,
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(user_doc)
    
    is_super_admin = user_doc.get("is_super_admin", False) or is_super_admin_user(
        user_doc["email"],
        user_doc.get("role", "customer")
    )
    if user_doc.get("is_super_admin") != is_super_admin:
        await db.users.update_one(
            {"user_id": user_doc["user_id"]},
            {"$set": {"is_super_admin": is_super_admin, "updated_at": datetime.now(timezone.utc)}}
        )
        user_doc["is_super_admin"] = is_super_admin

    # Create JWT token
    token = create_jwt_token(
        user_doc["user_id"],
        user_doc["email"],
        user_doc.get("role", "customer"),
        user_doc.get("is_super_admin", False)
    )
    
    user_response = UserResponse(
        user_id=user_doc["user_id"],
        name=user_doc["name"],
        email=user_doc["email"],
        phone=user_doc.get("phone", ""),
        role=user_doc.get("role", "customer"),
        is_super_admin=user_doc.get("is_super_admin", False),
        picture=user_doc.get("picture"),
        unit_number=user_doc.get("unit_number"),
        block=user_doc.get("block"),
        location=user_doc.get("location"),
        created_at=user_doc.get("created_at", datetime.now(timezone.utc))
    )
    
    return AuthResponse(
        user=user_response,
        token=token,
        message="Google login successful"
    )


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: TokenData = Depends(require_auth)):
    """
    Get current authenticated user's data
    """
    user_doc = await db.users.find_one(
        {"user_id": current_user.user_id},
        {"_id": 0, "password_hash": 0}
    )
    
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return UserResponse(**user_doc)


@router.post("/logout")
async def logout():
    """
    Logout user - client should discard the JWT token
    """
    return {"message": "Logged out successfully"}


@router.put("/profile", response_model=UserResponse)
async def update_profile(
    request: Request,
    name: Optional[str] = None,
    phone: Optional[str] = None,
    unit_number: Optional[str] = None,
    block: Optional[str] = None,
    location: Optional[str] = None,
    current_user: TokenData = Depends(require_auth)
):
    """
    Update user profile
    """
    update_data = {"updated_at": datetime.now(timezone.utc)}
    
    if name:
        update_data["name"] = name
    if phone:
        update_data["phone"] = phone
    if unit_number:
        update_data["unit_number"] = unit_number
    if block:
        update_data["block"] = block
    if location:
        update_data["location"] = location
    
    await db.users.update_one(
        {"user_id": current_user.user_id},
        {"$set": update_data}
    )
    
    user_doc = await db.users.find_one(
        {"user_id": current_user.user_id},
        {"_id": 0, "password_hash": 0}
    )
    
    return UserResponse(**user_doc)


# ============================================
# ADMIN ROUTES
# ============================================

@router.get("/users", response_model=list)
async def list_users(
    role: Optional[str] = None,
    current_user: TokenData = Depends(require_admin)
):
    """
    List all users (admin only)
    Can filter by role
    """
    query = {}
    if role:
        query["role"] = role
    
    users = await db.users.find(
        query,
        {"_id": 0, "password_hash": 0}
    ).sort("created_at", -1).to_list(1000)
    
    return [UserResponse(**user) for user in users]


@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    new_role: Literal['customer', 'worker', 'admin'],
    current_user: TokenData = Depends(require_admin)
):
    """
    Update a user's role (admin only)
    """
    result = await db.users.update_one(
        {"user_id": user_id},
        {"$set": {"role": new_role, "updated_at": datetime.now(timezone.utc)}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": f"User role updated to {new_role}"}
