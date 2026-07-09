from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from datetime import datetime, timedelta

from app.dependencies import get_db, get_current_user
from app.models.signal import Signal
from app.models.strategy import Strategy

router = APIRouter()


@router.get("/list", summary="获取信号列表")
async def get_signals(
    strategy_id: str = Query(None, description="策略ID"),
    signal_type: str = Query(None, description="信号类型"),
    processed: bool = Query(None, description="是否已处理"),
    days: int = Query(7, description="查询天数"),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取信号列表"""
    query = select(Signal).where(Signal.user_id == current_user["user_id"])

    if strategy_id:
        query = query.where(Signal.strategy_id == strategy_id)

    if signal_type:
        query = query.where(Signal.signal_type == signal_type)

    if processed is not None:
        query = query.where(Signal.processed == processed)

    # 时间范围
    start_date = datetime.utcnow() - timedelta(days=days)
    query = query.where(Signal.created_at >= start_date)

    query = query.order_by(Signal.created_at.desc())

    result = await db.execute(query)
    signals = result.scalars().all()

    return [
        {
            "id": s.id,
            "strategy_id": s.strategy_id,
            "signal_type": s.signal_type,
            "deviation": s.deviation,
            "current_price": s.current_price,
            "ma_value": s.ma_value,
            "processed": s.processed,
            "created_at": s.created_at,
        }
        for s in signals
    ]


@router.post("/trigger/{strategy_id}", summary="手动触发策略检测")
async def trigger_strategy_check(
    strategy_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """手动触发单个策略的信号检测"""
    from app.services.strategy_engine import engine_instance

    # 验证策略归属
    result = await db.execute(
        select(Strategy).where(
            and_(
                Strategy.id == strategy_id,
                Strategy.user_id == current_user["user_id"],
            )
        )
    )
    strategy = result.scalar_one_or_none()
    if not strategy:
        return {"error": "策略不存在"}

    signal = await engine_instance.check_strategy(strategy)

    if signal:
        return {"message": "信号已生成", "signal": {"id": signal.id, "type": signal.signal_type}}
    else:
        return {"message": "未生成新信号"}


@router.get("/deviation/{etf_code}", summary="计算当前偏离度")
async def get_current_deviation(
    etf_code: str,
    ma_period: int = Query(20, description="均线周期"),
    current_user: dict = Depends(get_current_user),
):
    """计算指定ETF的当前偏离度（用于策略配置预览）"""
    from app.services.strategy_engine import engine_instance

    # 获取实时价格
    current_price = await engine_instance.get_etf_price(etf_code)
    if current_price is None:
        return {"error": "无法获取价格"}

    # 获取历史数据
    history = await engine_instance.get_etf_history(etf_code)
    if history is None or len(history) < ma_period:
        return {"error": "历史数据不足"}

    # 计算均线
    import pandas as pd
    prices_series = pd.Series(history)
    ma_value = prices_series.tail(ma_period).mean()

    # 计算偏离度
    from app.utils.indicators import calculate_deviation
    deviation = calculate_deviation(current_price, ma_value)

    return {
        "etf_code": etf_code,
        "current_price": current_price,
        "ma_period": ma_period,
        "ma_value": round(ma_value, 4),
        "deviation": round(deviation, 2),
        "in_low_zone": deviation <= -5.0,
        "in_deep_zone": deviation <= -15.0,
    }
