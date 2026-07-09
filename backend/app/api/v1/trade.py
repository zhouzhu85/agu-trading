from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.dependencies import get_db, get_current_user
from app.models.order import Order
from app.models.position import Position
from app.models.strategy import Strategy
from app.schemas.trade import OrderResponse
from app.services.trade_service import TradeService

router = APIRouter()


@router.post("/buy", summary="买入（模拟）")
async def buy(
    strategy_id: str,
    etf_code: str,
    amount: float,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """买入ETF（模拟交易）"""
    # 获取策略信息
    result = await db.execute(
        select(Strategy).where(
            Strategy.id == strategy_id,
            Strategy.user_id == current_user["user_id"],
        )
    )
    strategy = result.scalar_one_or_none()
    if not strategy:
        raise HTTPException(status_code=404, detail="策略不存在")

    # 获取当前价格
    from app.services.strategy_engine import engine_instance
    current_price = await engine_instance.get_etf_price(etf_code)
    if current_price is None:
        raise HTTPException(status_code=400, detail="无法获取价格")

    # 创建订单
    order = await TradeService.create_order(
        db=db,
        user_id=current_user["user_id"],
        strategy_id=strategy_id,
        etf_code=etf_code,
        etf_name=strategy.etf_name,
        direction="buy",
        amount=amount,
        trigger_price=current_price,
    )
    await db.commit()

    return {
        "order_id": str(order.id),
        "status": order.status,
        "risk_check_passed": order.risk_check_passed,
        "risk_check_detail": order.risk_check_detail,
    }


@router.post("/sell", summary="卖出（模拟）")
async def sell(
    position_id: str,
    sell_price: float,
    sell_shares: float = None,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """卖出持仓（模拟交易）"""
    try:
        order = await TradeService.sell_position(
            db=db,
            user_id=current_user["user_id"],
            position_id=position_id,
            sell_price=sell_price,
            sell_shares=sell_shares,
        )
        await db.commit()

        return {
            "order_id": str(order.id),
            "status": order.status,
            "filled_price": order.filled_price,
            "amount": order.amount,
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/orders", response_model=list[OrderResponse], summary="获取订单列表")
async def get_orders(
    status: str = Query(None, description="订单状态"),
    limit: int = Query(50, description="数量限制"),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取当前用户的订单列表"""
    orders = await TradeService.get_user_orders(
        db, current_user["user_id"], status, limit
    )
    return orders


@router.get("/orders/{order_id}", summary="获取订单详情")
async def get_order_detail(
    order_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取订单详情"""
    order = await TradeService.get_order_detail(db, order_id, current_user["user_id"])
    if not order:
        raise HTTPException(status_code=404, detail="订单不存在")

    return {
        "id": str(order.id),
        "strategy_id": str(order.strategy_id),
        "etf_code": order.etf_code,
        "etf_name": order.etf_name,
        "direction": order.direction,
        "order_type": order.order_type,
        "trigger_price": order.trigger_price,
        "filled_price": order.filled_price,
        "amount": order.amount,
        "shares": order.shares,
        "fee": order.fee,
        "status": order.status,
        "risk_check_passed": order.risk_check_passed,
        "risk_check_detail": order.risk_check_detail,
        "broker_order_id": order.broker_order_id,
        "filled_at": order.filled_at.isoformat() if order.filled_at else None,
        "created_at": order.created_at.isoformat(),
    }


@router.get("/positions", summary="获取持仓列表")
async def get_positions(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取当前用户的持仓列表"""
    positions = await TradeService.get_user_positions(db, current_user["user_id"])

    # 获取实时价格计算盈亏
    from app.services.strategy_engine import engine_instance
    result = []
    for pos in positions:
        current_price = await engine_instance.get_etf_price(pos.etf_code)
        item = {
            "id": str(pos.id),
            "etf_code": pos.etf_code,
            "etf_name": pos.etf_name,
            "shares": pos.shares,
            "avg_cost": pos.avg_cost,
            "total_invested": pos.total_invested,
        }
        if current_price:
            item["current_price"] = current_price
            item["market_value"] = pos.shares * current_price
            item["profit_loss"] = item["market_value"] - pos.total_invested
            item["profit_loss_percent"] = (
                item["profit_loss"] / pos.total_invested * 100
                if pos.total_invested > 0 else 0
            )
        result.append(item)
    return result


@router.get("/portfolio", summary="获取投资组合汇总")
async def get_portfolio(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取投资组合汇总信息"""
    positions = await TradeService.get_user_positions(db, current_user["user_id"])

    total_invested = 0.0
    total_market_value = 0.0

    from app.services.strategy_engine import engine_instance
    for pos in positions:
        total_invested += pos.total_invested
        current_price = await engine_instance.get_etf_price(pos.etf_code)
        if current_price:
            total_market_value += pos.shares * current_price

    total_profit = total_market_value - total_invested
    total_profit_percent = (total_profit / total_invested * 100) if total_invested > 0 else 0

    return {
        "total_invested": round(total_invested, 2),
        "total_market_value": round(total_market_value, 2),
        "total_profit": round(total_profit, 2),
        "total_profit_percent": round(total_profit_percent, 2),
        "position_count": len(positions),
    }
