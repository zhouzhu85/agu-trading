from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.dependencies import get_db, get_current_user
from app.models.strategy import Strategy
from app.schemas.strategy import (
    StrategyCreateRequest,
    StrategyUpdateRequest,
    StrategyResponse,
    StrategyListResponse,
)
from app.services.strategy_service import StrategyService

router = APIRouter()


@router.post("", response_model=StrategyResponse, summary="创建策略")
async def create_strategy(
    req: StrategyCreateRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """创建新的量化策略"""
    strategy = await StrategyService.create_strategy(db, current_user["user_id"], req)
    await db.commit()
    return strategy


@router.get("", response_model=StrategyListResponse, summary="获取策略列表")
async def get_strategies(
    status: Optional[str] = Query(None, description="状态筛选"),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取当前用户的策略列表"""
    strategies = await StrategyService.get_user_strategies(db, current_user["user_id"], status)
    return StrategyListResponse(items=strategies, total=len(strategies))


@router.get("/{strategy_id}", response_model=StrategyResponse, summary="获取策略详情")
async def get_strategy(
    strategy_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取单个策略详情"""
    strategy = await StrategyService.get_strategy(db, strategy_id, current_user["user_id"])
    if not strategy:
        raise HTTPException(status_code=404, detail="策略不存在")
    return strategy


@router.put("/{strategy_id}", response_model=StrategyResponse, summary="更新策略")
async def update_strategy(
    strategy_id: str,
    req: StrategyUpdateRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """更新策略配置"""
    strategy = await StrategyService.get_strategy(db, strategy_id, current_user["user_id"])
    if not strategy:
        raise HTTPException(status_code=404, detail="策略不存在")
    strategy = await StrategyService.update_strategy(db, strategy, req)
    await db.commit()
    return strategy


@router.delete("/{strategy_id}", summary="删除策略")
async def delete_strategy(
    strategy_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """删除策略（设置为停止状态）"""
    strategy = await StrategyService.get_strategy(db, strategy_id, current_user["user_id"])
    if not strategy:
        raise HTTPException(status_code=404, detail="策略不存在")
    await StrategyService.delete_strategy(db, strategy)
    await db.commit()
    return {"message": "策略已停止"}
