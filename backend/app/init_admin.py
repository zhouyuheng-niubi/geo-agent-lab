"""Create default admin user on startup if not exists."""

import bcrypt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.database import AsyncSessionLocal
from app.models.user import User, Organization


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


async def ensure_admin_exists():
    async with AsyncSessionLocal() as db:
        result = await db.execute(select(User).where(User.name == "admin"))
        if result.scalar_one_or_none():
            return

        org = Organization(name="GEO Agent")
        db.add(org)
        await db.flush()

        admin = User(
            email="maintainer@example.com",
            name="admin",
            hashed_password=hash_password("admin123"),
            role="admin",
            org_id=org.id,
        )
        db.add(admin)
        await db.commit()
        print("[Init] Admin account created: admin / admin123")
