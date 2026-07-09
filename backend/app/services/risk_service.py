"""
风控服务
实现交易前的风险控制检查
"""
from datetime import datetime, time
from typing import Optional, Tuple
import logging

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.strategy import Strategy
from app.models.order import Order
from app.models.position import Position
from app.models.user_settings import UserSettings

logger = logging.getLogger(__name__)


class RiskService:
    """风控服务类"""

    # 风控规则常量
    MAX_SINGLE_AMOUNT = 10000.0  # 单笔最大金额
    MAX_DAILY_AMOUNT = 50000.0   # 日内累计最大金额
    MAX_STRATEGY_TOTAL = 200000.0  # 策略总资金上限
    MIN_BUY_AMOUNT = 100.0       # 最小买入金额

    # 交易时段（A股）
    MORNING_START = time(9, 30)
    MORNING_END = time(11, 30)
    AFTERNOON_START = time(13, 0)
    AFTERNOON_END = time(15, 0)

    @staticmethod
    def is_trading_time() -> Tuple[bool, str]:
        """检查当前是否为交易时段"""
        now = datetime.now().time()
        weekday = datetime.now().weekday()

        # 周末不交易
        if weekday >= 5:
            return False, "今天是周末，非交易时段"

        # 检查交易时段
        in_morning = RiskService.MORNING_START <= now <= RiskService.MORNING_END
        in_afternoon = RiskService.AFTERNOON_START <= now <= RiskService.AFTERNOON_END

        if not (in_morning or in_afternoon):
            return False, "当前非交易时段（交易时间：9:30-11:30, 13:00-15:00）"

        return True, "交易中"

    @staticmethod
    async def check_before_trade(
        db: AsyncSession,
        user_id: str,
        strategy: Strategy,
        amount: float,
    ) -> Tuple[bool, str]:
        """
        交易前风控预检
        :return: (是否通过, 不通过原因)
        """
        # 读取用户个性化风控设置（不存在则使用默认值）
        settings = await RiskService._load_user_settings(db, user_id)

        # 0. 系统级风控（用户在设置中开启熔断时生效，指数跌幅 > 5% 暂停）
        if settings.circuit_breaker:
            system_ok, system_msg = await RiskService.check_system_risk(threshold=-5.0)
            if not system_ok:
                return False, f"系统风控拦截：{system_msg}"

        # 1. 单笔金额上限（使用策略配置或用户设置上限）
        max_single = min(strategy.buy_amount * 2, settings.single_max)
        if amount > max_single:
            return False, f"单笔金额超过上限 {max_single} 元"

        # 2. 最小买入金额
        if amount < RiskService.MIN_BUY_AMOUNT:
            return False, f"买入金额低于最小限制 {RiskService.MIN_BUY_AMOUNT} 元"

        # 3. 策略总资金上限
        if strategy.total_invested + amount > strategy.total_limit:
            return False, f"超过策略总资金上限 {strategy.total_limit} 元"

        today = datetime.utcnow().date()

        # 4. 单策略日内累计上限
        result = await db.execute(
            select(func.coalesce(func.sum(Order.amount), 0)).where(
                Order.user_id == user_id,
                Order.strategy_id == strategy.id,
                Order.direction == "buy",
                func.date(Order.created_at) == today,
                Order.status.in_(["pending", "filled"]),
            )
        )
        daily_total = float(result.scalar() or 0)
        if daily_total + amount > settings.intraday_max:
            return False, f"日内累计买入超过上限 {settings.intraday_max} 元"

        # 4b. 单用户日内总额上限（跨策略汇总）
        result_user = await db.execute(
            select(func.coalesce(func.sum(Order.amount), 0)).where(
                Order.user_id == user_id,
                Order.direction == "buy",
                func.date(Order.created_at) == today,
                Order.status.in_(["pending", "filled"]),
            )
        )
        user_daily_total = float(result_user.scalar() or 0)
        if user_daily_total + amount > settings.daily_limit:
            return False, f"单用户日内累计超过上限 {settings.daily_limit} 元"

        # 5. 每日最大买入次数
        if strategy.today_trade_count >= strategy.daily_max:
            return False, f"今日买入次数已达上限 {strategy.daily_max} 次"

        # 6. 交易时段检查（可选：模拟交易可跳过）
        # is_trading, trading_msg = RiskService.is_trading_time()
        # if not is_trading:
        #     return False, trading_msg

        return True, "风控通过"

    @staticmethod
    async def update_daily_trade_count(db: AsyncSession, strategy: Strategy):
        """更新策略的每日交易次数"""
        today = datetime.utcnow().date()
        if strategy.last_trade_date != today:
            strategy.today_trade_count = 0
            strategy.last_trade_date = today

        strategy.today_trade_count += 1
        await db.flush()

    @staticmethod
    async def _load_user_settings(db: AsyncSession, user_id: str) -> UserSettings:
        """读取（或创建）当前用户的风控设置"""
        result = await db.execute(
            select(UserSettings).where(UserSettings.user_id == user_id)
        )
        row = result.scalar_one_or_none()
        if row is None:
            row = UserSettings(user_id=user_id)
            db.add(row)
            await db.flush()
        return row

    @staticmethod
    async def check_system_risk(threshold: float = -7.0) -> Tuple[bool, str]:
        """
        系统级风控检查（熔断机制）
        :param threshold: 触发熔断的指数跌幅阈值（默认 -7%）
        :return: (是否正常, 异常原因)
        """
        try:
            import akshare as ak
            # 获取上证指数
            df = ak.stock_zh_index_spot_em()
            sh_index = df[df['代码'] == '000001']
            if not sh_index.empty:
                change_pct = float(sh_index.iloc[0]['涨跌幅'])
                if change_pct <= threshold:
                    return False, f"市场触发熔断（上证指数跌幅 {change_pct:.2f}%）"
        except Exception as e:
            logger.warning(f"系统风控检查失败: {e}")

        return True, "系统正常"
