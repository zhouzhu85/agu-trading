import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import String, Float, Integer, Boolean, Text, ForeignKey, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.dependencies import Base


class Strategy(Base):
    __tablename__ = "strategies"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    etf_code: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    etf_name: Mapped[str] = mapped_column(String(50), nullable=False)

    # 均线配置
    ma_period: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    low_threshold: Mapped[float] = mapped_column(Float, default=-5.0, nullable=False)
    deep_threshold: Mapped[float] = mapped_column(Float, default=-15.0, nullable=False)

    # 买入配置
    buy_amount: Mapped[float] = mapped_column(Float, default=1000.0, nullable=False)
    deep_multiplier: Mapped[float] = mapped_column(Float, default=2.0, nullable=False)
    daily_max: Mapped[int] = mapped_column(Integer, default=3, nullable=False)
    total_limit: Mapped[float] = mapped_column(Float, default=50000.0, nullable=False)

    # 状态
    status: Mapped[str] = mapped_column(String(20), default="running", index=True)
    start_date: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    end_date: Mapped[Optional[datetime]] = mapped_column(nullable=True)

    # 交易模式
    trading_mode: Mapped[str] = mapped_column(String(20), default="simulated", nullable=False)
    broker_account: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    broker_type: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)

    # 统计
    total_invested: Mapped[float] = mapped_column(Float, default=0.0)
    today_trade_count: Mapped[int] = mapped_column(Integer, default=0)
    last_trade_date: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)

    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=datetime.utcnow, onupdate=datetime.utcnow)

    # 关系
    user = relationship("User", back_populates="strategies")
    signals = relationship("Signal", back_populates="strategy", cascade="all, delete-orphan")
    orders = relationship("Order", back_populates="strategy", cascade="all, delete-orphan")
    positions = relationship("Position", back_populates="strategy", cascade="all, delete-orphan")

    __table_args__ = (
        Index("idx_user_status", "user_id", "status"),
        Index("idx_etf_status", "etf_code", "status"),
    )
