import pandas as pd
import numpy as np
from datetime import datetime
from typing import Optional, Dict


def calculate_ma(prices: pd.Series, period: int) -> Optional[float]:
    """
    计算移动平均线
    :param prices: 价格序列（按时间升序）
    :param period: 均线周期
    :return: 当前MA值
    """
    if len(prices) < period:
        return None
    return prices.tail(period).mean()


def calculate_deviation(current_price: float, ma_value: float) -> float:
    """
    计算均线偏离度
    公式: (当前价 - MA) / MA × 100%
    :return: 偏离度（百分比）
    """
    if ma_value == 0:
        return 0.0
    return (current_price - ma_value) / ma_value * 100


def detect_signal(
    current_price: float,
    ma_period: int,
    ma_value: Optional[float],
    low_threshold: float,
    deep_threshold: float,
    prev_deviation: Optional[float] = None,
) -> Optional[str]:
    """
    检测信号类型
    :param current_price: 当前价格
    :param ma_period: 均线周期
    :param ma_value: 均线值
    :param low_threshold: 低位阈值（负值，如 -5.0）
    :param deep_threshold: 深度低位阈值（负值，如 -15.0）
    :param prev_deviation: 前一时刻偏离度（用于检测状态变化）
    :return: 信号类型 或 None
    """
    if ma_value is None:
        return None

    deviation = calculate_deviation(current_price, ma_value)

    # 进入低位区：偏离度从上方穿越低位阈值
    if prev_deviation is not None and prev_deviation > low_threshold and deviation <= low_threshold:
        return "enter_low"

    # 进入深度低位：偏离度从上方穿越深度低位阈值
    if prev_deviation is not None and prev_deviation > deep_threshold and deviation <= deep_threshold:
        return "enter_deep"

    # 离开低位区：偏离度从下方穿越低位阈值
    if prev_deviation is not None and prev_deviation < low_threshold and deviation >= low_threshold:
        return "leave_low"

    # 已在低位区内（持续信号）
    if deviation <= low_threshold:
        return "in_low"

    return None


def calculate_all_ma(prices: pd.Series, periods: list[int]) -> Dict[int, Optional[float]]:
    """
    批量计算多个周期的均线
    :param prices: 价格序列
    :param periods: 均线周期列表
    :return: {周期: MA值}
    """
    result = {}
    for period in periods:
        result[period] = calculate_ma(prices, period)
    return result
