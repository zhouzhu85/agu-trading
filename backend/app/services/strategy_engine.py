"""
策略引擎 - 信号检测服务
负责定时检测所有运行中的策略，计算偏离度，生成交易信号
"""
import akshare as ak
import pandas as pd
from datetime import datetime, timedelta
from typing import Optional, List
import logging

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select, and_

from app.config import settings
from app.models.strategy import Strategy
from app.models.signal import Signal
from app.models.user import User
from app.utils.indicators import calculate_ma, calculate_deviation, detect_signal

logger = logging.getLogger(__name__)


class StrategyEngine:
    """策略引擎核心类"""

    def __init__(self):
        self.engine = create_async_engine(
            settings.DATABASE_URL.replace("postgresql://", "postgresql+asyncpg://"),
        )
        self.async_session = sessionmaker(
            self.engine, class_=AsyncSession, expire_on_commit=False
        )

    async def get_etf_price(self, etf_code: str) -> Optional[float]:
        """获取ETF实时价格"""
        try:
            df = ak.fund_etf_spot_em()
            row = df[df["代码"] == etf_code]
            if not row.empty:
                return float(row.iloc[0]["最新价"])
        except Exception as e:
            logger.error(f"获取ETF价格失败 {etf_code}: {e}")
        return None

    async def get_etf_history(self, etf_code: str, days: int = 300) -> Optional[list[float]]:
        """获取ETF历史价格（用于计算均线）"""
        try:
            start_date = (datetime.now() - timedelta(days=days)).strftime("%Y%m%d")
            end_date = datetime.now().strftime("%Y%m%d")
            df = ak.fund_etf_hist_em(
                symbol=etf_code,
                period="daily",
                start_date=start_date,
                end_date=end_date,
                adjust="qfq",
            )
            return df["收盘"].tolist()
        except Exception as e:
            logger.error(f"获取ETF历史数据失败 {etf_code}: {e}")
            return None

    async def check_strategy(self, strategy: Strategy) -> Optional[Signal]:
        """
        检查单个策略，生成信号
        :return: 生成的信号（如果有）
        """
        # 获取实时价格
        current_price = await self.get_etf_price(strategy.etf_code)
        if current_price is None:
            logger.warning(f"无法获取 {strategy.etf_code} 的价格")
            return None

        # 获取历史数据计算均线
        history = await self.get_etf_history(strategy.etf_code)
        if history is None or len(history) < strategy.ma_period:
            logger.warning(f"历史数据不足 {strategy.etf_code}")
            return None

        # 计算均线
        prices_series = pd.Series(history)
        ma_value = prices_series.tail(strategy.ma_period).mean()

        # 计算偏离度
        deviation = calculate_deviation(current_price, ma_value)

        # 检测信号
        signal_type = detect_signal(
            current_price=current_price,
            ma_period=strategy.ma_period,
            ma_value=ma_value,
            low_threshold=strategy.low_threshold,
            deep_threshold=strategy.deep_threshold,
        )

        if signal_type is None:
            return None

        # 创建信号记录
        async with self.async_session() as session:
            # 信号去重：检查30分钟内是否有相同信号
            thirty_min_ago = datetime.utcnow() - timedelta(minutes=30)
            existing = await session.execute(
                select(Signal).where(
                    and_(
                        Signal.strategy_id == strategy.id,
                        Signal.signal_type == signal_type,
                        Signal.created_at > thirty_min_ago,
                    )
                )
            )
            if existing.scalar_one_or_none():
                logger.info(f"信号去重：{strategy.id} {signal_type}")
                return None

            # 创建新信号
            signal = Signal(
                strategy_id=strategy.id,
                user_id=strategy.user_id,
                signal_type=signal_type,
                deviation=deviation,
                current_price=current_price,
                ma_value=ma_value,
                processed=False,
            )
            session.add(signal)
            await session.commit()
            await session.refresh(signal)

            logger.info(f"生成信号：{signal.id} {signal_type} 偏离度={deviation:.2f}%")
            return signal

    async def run_once(self):
        """执行一次全量策略检测"""
        async with self.async_session() as session:
            # 获取所有运行中的策略
            result = await session.execute(
                select(Strategy).where(Strategy.status == "running")
            )
            strategies = result.scalars().all()

        logger.info(f"开始检测 {len(strategies)} 个运行中的策略")

        signals = []
        for strategy in strategies:
            try:
                signal = await self.check_strategy(strategy)
                if signal:
                    signals.append(signal)
            except Exception as e:
                logger.error(f"检测策略失败 {strategy.id}: {e}")

        logger.info(f"检测完成，生成 {len(signals)} 个信号")
        return signals


# 全局引擎实例
engine_instance = StrategyEngine()
