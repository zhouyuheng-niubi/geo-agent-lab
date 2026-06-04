"""Billing API — credit balance, transactions, subscriptions."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional

from app.database import get_db
from app.models.billing import CreditBalance, CreditTransaction, SubscriptionPlan, UserSubscription

router = APIRouter()


# ─────────────────── Schemas ───────────────────

class RechargeRequest(BaseModel):
    amount: float
    user_id: str


# ─────────────────── Balance ───────────────────

@router.get("/balance")
async def get_balance(user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    """Get user's current credit balance."""
    result = await db.execute(select(CreditBalance).where(CreditBalance.user_id == user_id))
    balance = result.scalar_one_or_none()
    if not balance:
        # Create default balance
        balance = CreditBalance(user_id=user_id, balance=100.0, total_recharged=100.0)
        db.add(balance)
        await db.commit()
        await db.refresh(balance)

    return {
        "user_id": user_id,
        "balance": balance.balance,
        "total_recharged": balance.total_recharged,
        "total_consumed": balance.total_consumed,
    }


@router.post("/recharge")
async def recharge(data: RechargeRequest, db: AsyncSession = Depends(get_db)):
    """Add credits to user balance."""
    if data.amount <= 0:
        raise HTTPException(status_code=400, detail="充值金额必须大于 0")

    result = await db.execute(select(CreditBalance).where(CreditBalance.user_id == data.user_id))
    balance = result.scalar_one_or_none()

    if not balance:
        balance = CreditBalance(user_id=data.user_id, balance=0.0)
        db.add(balance)
        await db.flush()

    balance.balance += data.amount
    balance.total_recharged += data.amount

    # Record transaction
    tx = CreditTransaction(
        user_id=data.user_id,
        action="充值",
        amount=data.amount,
        balance_after=balance.balance,
        description=f"充值 ¥{data.amount:.2f}",
    )
    db.add(tx)
    await db.commit()

    return {"balance": balance.balance, "recharged": data.amount}


# ─────────────────── Transactions ───────────────────

@router.get("/transactions")
async def list_transactions(
    user_id: str = Query(...),
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
):
    """Get user's transaction history."""
    result = await db.execute(
        select(CreditTransaction)
        .where(CreditTransaction.user_id == user_id)
        .order_by(CreditTransaction.created_at.desc())
        .limit(limit)
    )
    items = result.scalars().all()
    return [
        {
            "id": t.id,
            "action": t.action,
            "engine_type": t.engine_type,
            "amount": t.amount,
            "balance_after": t.balance_after,
            "description": t.description,
            "created_at": str(t.created_at),
        }
        for t in items
    ]


# ─────────────────── Usage Stats ───────────────────

@router.get("/usage")
async def get_usage_stats(user_id: str = Query(...), db: AsyncSession = Depends(get_db)):
    """Get current month usage statistics."""
    from datetime import datetime, timedelta

    month_start = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    # Monthly consumption
    monthly_consumed = (await db.execute(
        select(func.sum(func.abs(CreditTransaction.amount)))
        .where(
            CreditTransaction.user_id == user_id,
            CreditTransaction.amount < 0,
            CreditTransaction.created_at >= month_start,
        )
    )).scalar() or 0

    # Monthly call count
    monthly_calls = (await db.execute(
        select(func.count())
        .select_from(CreditTransaction)
        .where(
            CreditTransaction.user_id == user_id,
            CreditTransaction.amount < 0,
            CreditTransaction.created_at >= month_start,
        )
    )).scalar() or 0

    # By engine breakdown
    engine_usage = (await db.execute(
        select(CreditTransaction.engine_type, func.count(), func.sum(func.abs(CreditTransaction.amount)))
        .where(
            CreditTransaction.user_id == user_id,
            CreditTransaction.amount < 0,
            CreditTransaction.created_at >= month_start,
            CreditTransaction.engine_type.isnot(None),
        )
        .group_by(CreditTransaction.engine_type)
    )).all()

    return {
        "monthly_consumed": round(float(monthly_consumed), 2),
        "monthly_calls": monthly_calls,
        "engine_breakdown": [
            {"engine": row[0], "calls": row[1], "cost": round(float(row[2] or 0), 2)}
            for row in engine_usage
        ],
    }


# ─────────────────── Plans ───────────────────

@router.get("/plans")
async def list_plans(db: AsyncSession = Depends(get_db)):
    """Get available subscription plans."""
    result = await db.execute(
        select(SubscriptionPlan)
        .where(SubscriptionPlan.is_active == True)
        .order_by(SubscriptionPlan.sort_order)
    )
    plans = result.scalars().all()

    if not plans:
        # Return default plans if none in DB
        return [
            {"name": "free", "display_name": "免费版", "price_monthly": 0, "max_projects": 1,
             "max_daily_checks": 5, "max_engines": 1, "features": ["1 个项目", "每日 5 次监控", "单引擎"]},
            {"name": "pro", "display_name": "专业版", "price_monthly": 299, "max_projects": 5,
             "max_daily_checks": 100, "max_engines": 3,
             "features": ["5 个项目", "每日 100 次", "3 引擎", "LLM 深度分析", "AI 模拟器", "GEO 体检"]},
            {"name": "enterprise", "display_name": "企业版", "price_monthly": 999, "max_projects": -1,
             "max_daily_checks": -1, "max_engines": 6,
             "features": ["无限项目", "无限监控", "全部引擎", "多模态知识库", "竞品雷达", "API 访问"]},
        ]

    return [
        {
            "name": p.name, "display_name": p.display_name, "price_monthly": p.price_monthly,
            "max_projects": p.max_projects, "max_daily_checks": p.max_daily_checks,
            "max_engines": p.max_engines, "features": p.features or [],
        }
        for p in plans
    ]
