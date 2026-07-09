"""
回测服务
对策略进行历史数据回测，评估策略性能
"""
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import logging
import asyncio

import pandas as pd
import numpy as np

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.strategy import Strategy
from app.models.order import Order

logger = logging.getLogger(__name__)


class BacktestService:
    """回测服务类"""

    @staticmethod
    async def run_backtest(
        db: AsyncSession,
        strategy_id: str,
        start_date: str,
        end_date: str,
        initial_capital: float = 100000.0,
    ) -> Dict[str, Any]:
        """
        运行回测
        :param strategy_id: 策略ID
        :param start_date: 开始日期 YYYY-MM-DD
        :param end_date: 结束日期 YYYY-MM-DD
        :param initial_capital: 初始资金
        :return: 回测结果
        """
        # 获取策略
        result = await db.execute(
            select(Strategy).where(Strategy.id == strategy_id)
        )
        strategy = result.scalar_one_or_none()
        if not strategy:
            raise ValueError("策略不存在")

        # 获取历史数据
        hist_data = await BacktestService.fetch_historical_data(
            strategy.etf_code, start_date, end_date
        )
        if hist_data.empty:
            raise ValueError("历史数据为空")

        # 计算均线
        hist_data = BacktestService.calculate_moving_averages(hist_data, strategy.ma_period)

        # 运行回测模拟
        backtest_result = BacktestService.simulate_trading(
            hist_data, strategy, initial_capital
        )

        return backtest_result

    @staticmethod
    async def fetch_historical_data(
        etf_code: str,
        start_date: str,
        end_date: str,
    ) -> pd.DataFrame:
        """
        获取历史数据
        使用 akshare 获取ETF历史数据
        """
        try:
            import akshare as ak

            # 转换日期格式
            start = start_date.replace("-", "")
            end = end_date.replace("-", "")

            # 获取历史数据
            df = ak.fund_etf_hist_em(
                symbol=etf_code,
                period="daily",
                start_date=start,
                end_date=end,
                adjust="",
            )

            if df.empty:
                logger.warning(f"未获取到 {etf_code} 的历史数据")
                return pd.DataFrame()

            # 重命名列
            df = df.rename(columns={
                "日期": "date",
                "开盘": "open",
                "收盘": "close",
                "最高": "high",
                "最低": "low",
                "成交量": "volume",
                "成交额": "amount",
            })

            # 转换日期格式
            df["date"] = pd.to_datetime(df["date"])
            df = df.sort_values("date")

            return df

        except Exception as e:
            logger.error(f"获取历史数据失败: {e}")
            return pd.DataFrame()

    @staticmethod
    def calculate_moving_averages(
        df: pd.DataFrame,
        ma_period: int,
    ) -> pd.DataFrame:
        """
        计算均线
        """
        df[f"ma{ma_period}"] = df["close"].rolling(window=ma_period).mean()
        return df

    @staticmethod
    def simulate_trading(
        df: pd.DataFrame,
        strategy: Strategy,
        initial_capital: float,
    ) -> Dict[str, Any]:
        """
        模拟交易
        """
        cash = initial_capital
        position = 0.0
        position_cost = 0.0
        trades = []
        portfolio_values = []

        for idx, row in df.iterrows():
            date = row["date"]
            close = row["close"]
            ma = row[f"ma{strategy.ma_period}"]

            if pd.isna(ma):
                continue

            # 计算偏离度
            deviation = (close - ma) / ma * 100

            # 买入信号：偏离度低于低位阈值
            if deviation < strategy.low_threshold and position == 0:
                # 买入
                buy_amount = strategy.buy_amount
                if buy_amount > cash:
                    buy_amount = cash

                shares = buy_amount / close
                fee = buy_amount * 0.0003

                cash -= (buy_amount + fee)
                position += shares
                position_cost = close

                trades.append({
                    "date": date,
                    "action": "buy",
                    "price": close,
                    "shares": shares,
                    "amount": buy_amount,
                    "fee": fee,
                    "deviation": deviation,
                })

            # 卖出信号：偏离度回到0以上
            elif deviation > 0 and position > 0:
                # 卖出
                sell_amount = position * close
                fee = sell_amount * 0.0003

                cash += (sell_amount - fee)

                profit = sell_amount - (position * position_cost) - fee

                trades.append({
                    "date": date,
                    "action": "sell",
                    "price": close,
                    "shares": position,
                    "amount": sell_amount,
                    "fee": fee,
                    "profit": profit,
                    "deviation": deviation,
                })

                position = 0
                position_cost = 0

            # 记录组合价值
            portfolio_value = cash + (position * close)
            portfolio_values.append({
                "date": date,
                "value": portfolio_value,
            })

        # 计算性能指标
        metrics = BacktestService.calculate_metrics(
            initial_capital, portfolio_values, trades
        )

        return {
            "initial_capital": initial_capital,
            "final_value": portfolio_values[-1]["value"] if portfolio_values else initial_capital,
            "total_return": metrics["total_return"],
            "annual_return": metrics["annual_return"],
            "sharpe_ratio": metrics["sharpe_ratio"],
            "max_drawdown": metrics["max_drawdown"],
            "win_rate": metrics["win_rate"],
            "total_trades": len(trades),
            "trades": trades,
            "portfolio_values": portfolio_values,
        }

    @staticmethod
    def calculate_metrics(
        initial_capital: float,
        portfolio_values: List[Dict],
        trades: List[Dict],
    ) -> Dict[str, float]:
        """
        计算性能指标
        """
        if not portfolio_values:
            return {
                "total_return": 0,
                "annual_return": 0,
                "sharpe_ratio": 0,
                "max_drawdown": 0,
                "win_rate": 0,
            }

        final_value = portfolio_values[-1]["value"]
        total_return = (final_value - initial_capital) / initial_capital * 100

        # 年化收益
        days = len(portfolio_values)
        annual_return = (1 + total_return / 100) ** (365 / days) - 1 if days > 0 else 0
        annual_return *= 100

        # 最大回撤
        values = [pv["value"] for pv in portfolio_values]
        peak = pd.Series(values).cummax()
        drawdown = (pd.Series(values) - peak) / peak * 100
        max_drawdown = drawdown.min()

        # 夏普比率（简化）
        returns = pd.Series(values).pct_change().dropna()
        sharpe_ratio = returns.mean() / returns.std() * np.sqrt(252) if returns.std() > 0 else 0

        # 胜率
        profitable_trades = [t for t in trades if t.get("profit", 0) > 0]
        win_rate = len(profitable_trades) / len(trades) * 100 if trades else 0

        return {
            "total_return": round(total_return, 2),
            "annual_return": round(annual_return, 2),
            "sharpe_ratio": round(sharpe_ratio, 2),
            "max_drawdown": round(max_drawdown, 2),
            "win_rate": round(win_rate, 2),
        }
