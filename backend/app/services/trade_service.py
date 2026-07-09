"""
交易执行服务
处理订单创建、风控检查、委托下单
"""
from datetime import datetime
from typing import Optional
import logging

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.order import Order
from app.models.position import Position
from app.models.strategy import Strategy
from app.services.risk_service import RiskService

logger = logging.getLogger(__name__)


class TradeService:
    """交易执行服务类"""

    @staticmethod
    async def create_order(
        db: AsyncSession,
        user_id: str,
        strategy_id: str,
        etf_code: str,
        etf_name: str,
        direction: str,
        amount: float,
        trigger_price: float,
        order_type: str = "market",
    ) -> Order:
        """
        创建订单并执行风控检查
        """
        # 获取策略
        result = await db.execute(
            select(Strategy).where(
                Strategy.id == strategy_id,
                Strategy.user_id == user_id,
            )
        )
        strategy = result.scalar_one_or_none()
        if not strategy:
            raise ValueError("策略不存在")

        # 风控检查
        passed, reason = await RiskService.check_before_trade(
            db, user_id, strategy, amount
        )

        # 创建订单
        order = Order(
            user_id=user_id,
            strategy_id=strategy_id,
            etf_code=etf_code,
            etf_name=etf_name,
            direction=direction,
            order_type=order_type,
            trigger_price=trigger_price,
            amount=amount,
            status="pending",
            risk_check_passed=passed,
            risk_check_detail=reason,
        )
        db.add(order)

        if passed:
            # 风控通过，执行下单
            await TradeService.execute_order(db, order, strategy)
        else:
            logger.warning(f"订单 {order.id} 风控未通过: {reason}")

        await db.flush()
        return order

    @staticmethod
    async def execute_order(
        db: AsyncSession,
        order: Order,
        strategy: Strategy,
    ):
        """
        执行下单（支持模拟和实盘）
        """
        try:
            # 判断交易模式：模拟或实盘
            trading_mode = strategy.trading_mode if hasattr(strategy, 'trading_mode') else "simulated"

            if trading_mode == "simulated":
                # 模拟下单
                logger.info(f"模拟下单: {order.etf_code} {order.direction} {order.amount}元")

                # 模拟成交
                order.status = "filled"
                order.filled_price = order.trigger_price
                order.filled_at = datetime.utcnow()
                order.broker_order_id = f"SIM_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"

                # 计算份额（简化：不考虑手续费）
                order.shares = int(order.amount / order.filled_price / 100) * 100  # 整手
                order.fee = order.amount * 0.0003  # 万三手续费

            else:
                # 实盘下单（QMT）
                from app.services.broker_service import get_broker_service

                # 获取券商服务
                broker_config = {
                    "account": strategy.broker_account if hasattr(strategy, 'broker_account') else None,
                    "broker_type": strategy.broker_type if hasattr(strategy, 'broker_type') else "qmt",
                }
                broker = await get_broker_service(
                    broker_type=broker_config.get("broker_type", "qmt"),
                    config=broker_config
                )

                # 下单
                shares = int(order.amount / order.trigger_price / 100) * 100  # 整手
                result = await broker.place_order(
                    etf_code=order.etf_code,
                    direction=order.direction,
                    price=order.trigger_price,
                    shares=shares,
                    order_type=order.order_type,
                )

                if result["status"] == "submitted":
                    order.status = "submitted"
                    order.broker_order_id = result["order_id"]
                    # TODO: 异步查询成交状态
                    logger.info(f"订单 {order.id} 已提交至券商，券商订单号: {result['order_id']}")
                else:
                    order.status = "failed"
                    order.error_msg = result["message"]
                    logger.error(f"订单 {order.id} 提交失败: {result['message']}")
                    return

            # 如果已成交，更新持仓和策略统计
            if order.status == "filled":
                # 更新持仓
                await TradeService.update_position(db, order)

                # 更新策略统计
                strategy.total_invested += order.amount
                await RiskService.update_daily_trade_count(db, strategy)

                logger.info(f"订单 {order.id} 成交成功")

        except Exception as e:
            order.status = "failed"
            order.error_msg = str(e)
            logger.error(f"订单 {order.id} 执行失败: {e}")

    @staticmethod
    async def update_position(
        db: AsyncSession,
        order: Order,
    ):
        """更新持仓"""
        if order.status != "filled":
            return

        # 查询现有持仓
        result = await db.execute(
            select(Position).where(
                Position.user_id == order.user_id,
                Position.etf_code == order.etf_code,
                Position.strategy_id == order.strategy_id,
            )
        )
        position = result.scalar_one_or_none()

        if order.direction == "buy":
            # 买入：增加持仓
            if position:
                # 更新现有持仓
                total_shares = position.shares + (order.shares or 0)
                total_cost = position.avg_cost * position.shares + (order.filled_price or 0) * (order.shares or 0)
                position.shares = total_shares
                position.avg_cost = total_cost / total_shares if total_shares > 0 else 0
                position.total_invested += order.amount
            else:
                # 创建新持仓
                position = Position(
                    user_id=order.user_id,
                    strategy_id=order.strategy_id,
                    etf_code=order.etf_code,
                    etf_name=order.etf_name,
                    shares=order.shares or 0,
                    avg_cost=order.filled_price or 0,
                    total_invested=order.amount,
                )
                db.add(position)

        elif order.direction == "sell":
            # 卖出：减少持仓
            if position:
                position.shares -= (order.shares or 0)
                if position.shares <= 0:
                    # 持仓已全部卖出，删除记录
                    await db.delete(position)

        await db.flush()

    @staticmethod
    async def get_user_orders(
        db: AsyncSession,
        user_id: str,
        status: Optional[str] = None,
        limit: int = 50,
    ) -> list[Order]:
        """获取用户订单列表"""
        query = select(Order).where(Order.user_id == user_id)
        if status:
            query = query.where(Order.status == status)
        query = query.order_by(Order.created_at.desc()).limit(limit)
        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def get_user_positions(
        db: AsyncSession,
        user_id: str,
    ) -> list[Position]:
        """获取用户持仓列表"""
        query = select(Position).where(
            Position.user_id == user_id,
            Position.shares > 0,
        )
        result = await db.execute(query)
        return result.scalars().all()

    @staticmethod
    async def sell_position(
        db: AsyncSession,
        user_id: str,
        position_id: str,
        sell_price: float,
        sell_shares: Optional[float] = None,
    ) -> Order:
        """
        卖出持仓
        :param sell_shares: 卖出份额，None 表示全部卖出
        """
        # 查询持仓
        result = await db.execute(
            select(Position).where(
                Position.id == position_id,
                Position.user_id == user_id,
            )
        )
        position = result.scalar_one_or_none()
        if not position:
            raise ValueError("持仓不存在")

        # 确定卖出份额
        shares_to_sell = sell_shares or position.shares
        if shares_to_sell > position.shares:
            raise ValueError("卖出份额超过持仓")

        # 计算卖出金额
        amount = shares_to_sell * sell_price

        # 创建卖出订单
        order = Order(
            user_id=user_id,
            strategy_id=position.strategy_id,
            etf_code=position.etf_code,
            etf_name=position.etf_name,
            direction="sell",
            order_type="market",
            trigger_price=sell_price,
            amount=amount,
            shares=shares_to_sell,
            status="pending",
            risk_check_passed=True,
            risk_check_detail="卖出操作",
        )
        db.add(order)

        # 模拟成交
        order.status = "filled"
        order.filled_price = sell_price
        order.filled_at = datetime.utcnow()
        order.broker_order_id = f"SIM_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"
        order.fee = amount * 0.0003  # 万三手续费

        # 更新持仓
        await TradeService.update_position(db, order)

        await db.flush()
        return order

    @staticmethod
    async def get_order_detail(
        db: AsyncSession,
        order_id: str,
        user_id: str,
    ) -> Optional[Order]:
        """获取订单详情"""
        result = await db.execute(
            select(Order).where(
                Order.id == order_id,
                Order.user_id == user_id,
            )
        )
        return result.scalar_one_or_none()
