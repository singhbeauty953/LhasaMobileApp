import os
import logging
from pathlib import Path
from datetime import datetime
from typing import Optional
import uuid
import random

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request


class LogRequestsMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        print(f"Incoming request: {request.client.host} {request.url.path}")
        response = await call_next(request)
        return response

from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr
from dotenv import load_dotenv

# Load Environment Variables BEFORE importing services that read env vars
env_path = Path('.') / '.env'
load_dotenv(dotenv_path=env_path)

import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from services.email_notifications import send_email as send_html_email, get_email_template, NOTIFICATION_EMAIL


# -----------------------------
# Logging
# -----------------------------

# -----------------------------
# Logging
# -----------------------------
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# -----------------------------
# FastAPI App
# -----------------------------
app = FastAPI(title="Lhasa Backend API")
app.add_middleware(LogRequestsMiddleware)

# -----------------------------
# CORS
# -----------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -----------------------------
# MongoDB Connection
# -----------------------------
MONGO_URL = os.getenv("MONGO_URL")
DB_NAME = os.getenv("DB_NAME")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

consultation_collection = db["consultations"]
quotation_collection = db["quotations"]

# -----------------------------
# Email Config
# -----------------------------
SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT", "465"))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
NOTIFICATION_EMAIL = os.getenv("NOTIFICATION_EMAIL")


# -----------------------------
# Email Sender
# -----------------------------
async def send_email(subject: str, body: str):

    try:
        msg = MIMEMultipart()
        msg["From"] = SMTP_USER
        msg["To"] = NOTIFICATION_EMAIL
        msg["Subject"] = subject

        msg.attach(MIMEText(body, "plain"))

        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT) as server:
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(SMTP_USER, NOTIFICATION_EMAIL, msg.as_string())

        logger.info("Email sent successfully")

    except Exception as e:
        logger.error(f"Email sending failed: {e}")


# -----------------------------
# Models
# -----------------------------
class Consultation(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    address: str
    requirement: str
    date: str
    user_id: Optional[str] = None


class Quotation(BaseModel):
    name: str
    phone: str
    email: Optional[EmailStr] = None
    service: str
    budget: Optional[str] = None
    message: Optional[str] = None


# -----------------------------
# Root API
# -----------------------------
@app.get("/")
async def root():
    return {"message": "Lhasa Backend Running"}

# Simple ping endpoint for connectivity testing
@app.get("/ping")
async def ping():
    return {"status": "ok"}


# -----------------------------
# Create Consultation
# -----------------------------
@app.post("/api/consultations")
async def create_consultation(data: Consultation):

    consultation = data.dict()
    consultation["consultation_id"] = str(random.randint(100000000000, 999999999999))
    consultation["status"] = "pending"
    consultation["created_at"] = datetime.utcnow()

    result = await consultation_collection.insert_one(consultation)

    # Email to Lhasa Interiors (admin notification)
    admin_content = f"""
    <h2>New Consultation Booking</h2>
    <div class="info-box">
        <p><strong>Consultation ID:</strong> {consultation["consultation_id"]}</p>
        <p><strong>Customer Name:</strong> {data.name}</p>
        <p><strong>Phone:</strong> {data.phone}</p>
        <p><strong>Email:</strong> {data.email or 'Not provided'}</p>
        <p><strong>Address:</strong> {data.address}</p>
        <p><strong>Requirement:</strong> {data.requirement}</p>
        <p><strong>Preferred Date:</strong> {data.date}</p>
    </div>
    <p><span class="status-badge status-pending">Pending</span></p>
    <p style="color:#666;font-size:13px">Submitted on {datetime.utcnow().strftime('%d %b %Y, %I:%M %p')} UTC</p>
    """
    try:
        admin_html = get_email_template(admin_content, "New Consultation Booking")
        send_html_email(NOTIFICATION_EMAIL, f"New Consultation - {data.name}", admin_html)
    except Exception as e:
        logger.error(f"Failed to send admin consultation email: {e}")

    # Email to Customer (confirmation)
    if data.email:
        customer_content = f"""
        <h2>Your Consultation is Booked!</h2>
        <p>Hi <strong>{data.name}</strong>,</p>
        <p>Thank you for booking a consultation with Lhasa Interiors. We have received your request and our team will get in touch with you shortly.</p>
        <div class="info-box">
            <p><strong>Booking ID:</strong> {consultation["consultation_id"]}</p>
            <p><strong>Preferred Date:</strong> {data.date}</p>
            <p><strong>Requirement:</strong> {data.requirement}</p>
            <p><strong>Address:</strong> {data.address}</p>
        </div>
        <p>Our design expert will call you at <strong>{data.phone}</strong> to confirm the appointment.</p>
        <p style="margin-top:20px">For any queries, call us at <strong>+91-8448333561</strong> or WhatsApp us.</p>
        """
        try:
            customer_html = get_email_template(customer_content, "Consultation Confirmed - Lhasa Interiors")
            send_html_email(data.email, "Your Consultation is Booked - Lhasa Interiors", customer_html)
        except Exception as e:
            logger.error(f"Failed to send customer consultation email: {e}")

    return {
        "message": "Consultation submitted successfully",
        "consultation_id": consultation["consultation_id"],
    }


# -----------------------------
# Create Quotation
# -----------------------------
@app.post("/quotation")
async def create_quotation(data: Quotation):

    quotation = data.dict()
    quotation["created_at"] = datetime.utcnow()

    result = await quotation_collection.insert_one(quotation)

    email_body = f"""
New Quotation Request

Name: {data.name}
Phone: {data.phone}
Email: {data.email}
Service: {data.service}
Budget: {data.budget}
Message: {data.message}
"""

    await send_email("New Quotation Request", email_body)

    # Send confirmation/verification email to customer
    if data.email:
        customer_content = f"""
        <h2>Your Quotation Request is Received!</h2>
        <p>Hi <strong>{data.name}</strong>,</p>
        <p>Thank you for submitting a quotation request to Lhasa Interiors. Our team will review your request and contact you soon.</p>
        <div class="info-box">
            <p><strong>Service:</strong> {data.service}</p>
            <p><strong>Budget:</strong> {data.budget}</p>
            <p><strong>Message:</strong> {data.message}</p>
        </div>
        <p style="margin-top:20px">For any queries, call us at <strong>+91-8448333561</strong> or WhatsApp us.</p>
        """
        try:
            customer_html = get_email_template(customer_content, "Quotation Request Received - Lhasa Interiors")
            send_html_email(data.email, "Your Quotation Request is Received - Lhasa Interiors", customer_html)
        except Exception as e:
            logger.error(f"Failed to send customer quotation email: {e}")
    return {
        "message": "Quotation request submitted",
        "id": str(result.inserted_id),
    }


# -----------------------------
# Get All Consultations (Admin)
# -----------------------------
@app.get("/api/consultations/all")
async def get_all_consultations():

    consultations = []
    cursor = consultation_collection.find().sort("created_at", -1)

    async for doc in cursor:
        # Remove MongoDB _id and keep consultation_id
        doc.pop("_id", None)
        consultations.append(doc)

    return consultations


# -----------------------------
# Get All Quotations (Admin)
# -----------------------------
@app.get("/quotations")
async def get_quotations():

    quotations = []
    cursor = quotation_collection.find().sort("created_at", -1)

    async for doc in cursor:
        doc["_id"] = str(doc["_id"])
        quotations.append(doc)

    return quotations


# -----------------------------
# Include Route Modules
# -----------------------------
from routes import auth, admin, customer, otp, pricing, projects, vastu

app.include_router(auth.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(customer.router, prefix="/api")
app.include_router(otp.router, prefix="/api")
app.include_router(pricing.router, prefix="/api")
app.include_router(projects.router, prefix="/api")
app.include_router(vastu.router, prefix="/api")


# -----------------------------
# Public Reviews Endpoint
# -----------------------------
@app.get("/api/reviews")
async def get_public_reviews():
    """Return all admin-approved reviews. No auth required."""
    reviews = await db.reviews.find(
        {"status": "approved"},
        {"_id": 0, "customer_id": 0, "approved_by": 0}
    ).sort("approved_at", -1).to_list(100)
    return {"reviews": reviews, "total": len(reviews)}