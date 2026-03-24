"""
Seed Admin Script
Run this once to create the first admin user or promote an existing user to admin.

Usage:
  python seed_admin.py                          # Interactive mode
  python seed_admin.py --email admin@example.com --password Admin123  # Create new admin
  python seed_admin.py --promote user@example.com                     # Promote existing user
"""

import asyncio
import os
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
load_dotenv(dotenv_path=Path('.') / '.env')

from motor.motor_asyncio import AsyncIOMotorClient
import bcrypt

MONGO_URL = os.getenv("MONGO_URL")
DB_NAME = os.getenv("DB_NAME", "lhasa_db")
SUPER_ADMIN_EMAIL = os.getenv("SUPER_ADMIN_EMAIL", "sbeauty953@gmail.com").lower()

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]


async def promote_user(email: str):
    """Promote an existing user to admin by email."""
    user = await db.users.find_one({"email": email})
    if not user:
        print(f"No user found with email: {email}")
        return False

    if user.get("role") == "admin":
        is_super_admin = email.lower() == SUPER_ADMIN_EMAIL
        if user.get("is_super_admin") != is_super_admin:
            await db.users.update_one(
                {"email": email},
                {"$set": {"is_super_admin": is_super_admin, "email_verified": True, "updated_at": datetime.now(timezone.utc)}}
            )
            if is_super_admin:
                print(f"{email} is already an admin and is now marked as super admin.")
                return True
        print(f"{email} is already an admin.")
        return True

    await db.users.update_one(
        {"email": email},
        {"$set": {
            "role": "admin",
            "is_super_admin": email.lower() == SUPER_ADMIN_EMAIL,
            "email_verified": True,
            "updated_at": datetime.now(timezone.utc)
        }}
    )
    print(f"Successfully promoted {email} to admin!")
    return True


async def create_admin(email: str, password: str, name: str = "Admin"):
    """Create a new admin user."""
    existing = await db.users.find_one({"email": email})
    if existing:
        print(f"User with email {email} already exists (role: {existing.get('role')})")
        promote = input("Promote to admin? (y/n): ").strip().lower()
        if promote == 'y':
            return await promote_user(email)
        return False

    hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    user_doc = {
        "user_id": f"user_{uuid.uuid4().hex[:12]}",
        "name": name,
        "email": email,
        "password_hash": hashed,
        "phone": "",
        "role": "admin",
        "is_super_admin": email.lower() == SUPER_ADMIN_EMAIL,
        "picture": None,
        "unit_number": None,
        "block": None,
        "location": None,
        "auth_provider": "email",
        "is_active": True,
        "email_verified": True,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }
    await db.users.insert_one(user_doc)
    print(f"Admin user created successfully!")
    print(f"  Email: {email}")
    print(f"  Role: admin")
    print(f"  You can now log in from the app.")
    return True


async def main():
    args = sys.argv[1:]

    # Command line mode: --promote
    if "--promote" in args:
        idx = args.index("--promote")
        if idx + 1 < len(args):
            await promote_user(args[idx + 1])
            return

    # Command line mode: --email --password
    if "--email" in args and "--password" in args:
        email = args[args.index("--email") + 1]
        password = args[args.index("--password") + 1]
        name = "Admin"
        if "--name" in args:
            name = args[args.index("--name") + 1]
        await create_admin(email, password, name)
        return

    # Interactive mode
    print("=" * 40)
    print("  Lhasa Interiors - Admin Setup")
    print("=" * 40)
    print()
    print("1. Create a new admin account")
    print("2. Promote an existing user to admin")
    print()
    choice = input("Choose (1/2): ").strip()

    if choice == "1":
        name = input("Admin name: ").strip() or "Admin"
        email = input("Admin email: ").strip()
        password = input("Admin password: ").strip()
        if not email or not password:
            print("Email and password are required.")
            return
        await create_admin(email, password, name)
    elif choice == "2":
        email = input("User email to promote: ").strip()
        if not email:
            print("Email is required.")
            return
        await promote_user(email)
    else:
        print("Invalid choice.")


if __name__ == "__main__":
    asyncio.run(main())
