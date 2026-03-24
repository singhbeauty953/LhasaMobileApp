from fastapi import APIRouter
from database import db


router = APIRouter(tags=["projects"])


@router.get("/projects/public")
async def get_public_projects(limit: int = 20):
    items = await db.projects.find(
        {"visibility": {"$ne": "private"}},
        {"_id": 0}
    ).sort("created_at", -1).to_list(limit)

    return {
        "projects": items,
        "total": len(items),
    }
