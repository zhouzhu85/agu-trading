import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import String, Boolean, Float, Integer, JSON
from sqlalchemy.orm import Mapped, mapped_column, foreign

from app.dependencies import Base


def default_notification_settings() -> dict:
    """通知设置默认值：关键事件默认开启，每日摘要默认关闭"""
    return {
        "signal_trade": True,
        "trade_failed": True,
        "risk_reject": True,
        "status_change": True,
        "daily_summary": False,
    }


class UserSettings(Base):
    """用户个性化设置表（全局风控设置 + 通知设置，按用户保存）"""
    __tablename__ = "user_settings"

    user_id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    # 全局风控设置
    circuit_breaker: Mapped[bool] = mapped_column(Boolean, default=True)
    daily_limit: Mapped[float] = mapped_column(Float, default=100000.0)      # 单用户日限额
    single_max: Mapped[float] = mapped_column(Float, default=50000.0)        # 单笔金额上限
    intraday_max: Mapped[float] = mapped_column(Float, default=200000.0)     # 日内累计上限
    max_strategies: Mapped[int] = mapped_column(Integer, default=20)        # 最大策略数量
    # 通知设置（JSON 字典：key -> bool）
    notification_settings: Mapped[Optional[dict]] = mapped_column(
        JSON, default=default_notification_settings
    )
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        default=datetime.utcnow, onupdate=datetime.utcnow
    )
