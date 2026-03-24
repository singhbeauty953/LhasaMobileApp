"""
Shared MongoDB client — import `db` from here in all route modules.
A single AsyncIOMotorClient avoids connection-pool exhaustion from
multiple clients created per-module.
"""
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(dotenv_path=Path(__file__).parent / '.env')

_client = AsyncIOMotorClient(os.environ.get('MONGO_URL'))
db = _client[os.environ.get('DB_NAME', 'test_database')]
