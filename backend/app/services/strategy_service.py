from datetime import datetime
from typing import Optional, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, func

from app.models.strategy import Strategy
from app.models.signal import Signal
from app.models.order import Order
from app.models.user_settings import UserSettings
from app.schemas.strategy import StrategyCreateRequest, StrategyUpdateRequest
from fastapi import HTTPException


class StrategyService:
    """策略管理服务"""

    @staticmethod
    async def create_strategy(
        db: AsyncSession,
        user_id: str,
        req: StrategyCreateRequest,
    ) -> Strategy:
        """创建策略"""
        # 校验是否超过用户设置的最大策略数量
        settings_row = await db.execute(
            select(UserSettings).where(UserSettings.user_id == user_id)
        )
        settings = settings_row.scalar_one_or_none()
        max_strategies = settings.max_strategies if settings else 20

        existing = await db.execute(
            select(func.count())
            .select_from(Strategy)
            .where(Strategy.user_id == user_id, Strategy.status != "stopped")
        )
        active_count = int(existing.scalar() or 0)
        if active_count >= max_strategies:
            raise HTTPException(
                status_code=400,
                detail=f"已达到最大策略数量限制（{max_strategies}），无法继续创建",
            )

        strategy = Strategy(
            user_id=user_id,
            etf_code=req.etf_code,
            etf_name=req.etf_name,
            ma_period=req.ma_period,
            low_threshold=req.low_threshold,
            deep_threshold=req.deep_threshold,
            buy_amount=req.buy_amount,
            deep_multiplier=req.deep_multiplier,
            daily_max=req.daily_max,
            total_limit=req.total_limit,
            status="running",
        )
        db.add(strategy)
        await db.flush()
        return strategy

    @staticmethod
    async def get_user_strategies(
        db: AsyncSession,
        user_id: str,
        status: Optional[str] = None,
    ) -> List[Strategy]:
        """获取用户的策略列表"""
        query = select(Strategy).where(Strategy.user_id == user_id)
        if status:
            query = query.where(Strategy.status == status)
        query = query.order_by(Strategy.created_at.desc())
        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def get_strategy(
        db: AsyncSession,
        strategy_id: str,
        user_id: str,
    ) -> Optional[Strategy]:
        """获取单个策略"""
        result = await db.execute(
            select(Strategy).where(
                Strategy.id == strategy_id,
                Strategy.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def update_strategy(
        db: AsyncSession,
        strategy: Strategy,
        req: StrategyUpdateRequest,
    ) -> Strategy:
        """更新策略"""
        update_data = req.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(strategy, key, value)
        await db.flush()
        return strategy

    @staticmethod
    async def delete_strategy(
        db: AsyncSession,
        strategy: Strategy,
    ):
        """删除策略（设置为停止状态）"""
        strategy.status = "stopped"
        await db.flush()
