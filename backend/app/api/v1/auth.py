import bcrypt
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models.user import User, Organization
from app.schemas.auth import LoginRequest, RegisterRequest
from app.api.deps import create_access_token, get_current_user

router = APIRouter()


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), hashed.encode("utf-8"))


@router.post("/register")
async def register(data: RegisterRequest, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    org = Organization(name=data.org_name)
    db.add(org)
    await db.flush()

    user = User(
        email=data.email,
        name=data.name,
        hashed_password=hash_password(data.password),
        role="admin",
        org_id=org.id,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    token = create_access_token(user.id)
    return {
        "token": token,
        "user": {
            "id": user.id, "email": user.email, "name": user.name,
            "role": user.role.value if hasattr(user.role, 'value') else user.role,
            "org_id": user.org_id, "created_at": str(user.created_at),
        },
    }


@router.post("/login")
async def login(data: LoginRequest, db: AsyncSession = Depends(get_db)):
    email = data.email
    if "@" in email:
        result = await db.execute(select(User).where(User.email == email))
    else:
        result = await db.execute(select(User).where(User.name == email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="账号或密码错误")

    token = create_access_token(user.id)
    return {
        "token": token,
        "user": {
            "id": user.id, "email": user.email, "name": user.name,
            "role": user.role.value if hasattr(user.role, 'value') else user.role,
            "org_id": user.org_id, "created_at": str(user.created_at),
        },
    }


@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id, "email": current_user.email, "name": current_user.name,
        "role": current_user.role.value if hasattr(current_user.role, 'value') else current_user.role,
        "org_id": current_user.org_id, "created_at": str(current_user.created_at),
    }
