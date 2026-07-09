import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import String, Float, Integer, Text, ForeignKey, Index, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.dependencies import Base


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    strategy_id: Mapped[str] = mapped_column(String(36), ForeignKey("strategies.id"), nullable=False, index=True)
    signal_id: Mapped[Optional[str]] = mapped_column(String(36), ForeignKey("signals.id"), nullable=True)

    # 订单信息
    etf_code: Mapped[str] = mapped_column(String(10), nullable=False)
    etf_name: Mapped[str] = mapped_column(String(50), nullable=False)
    direction: Mapped[str] = mapped_column(String(4), default="buy", nullable=False)
    order_type: Mapped[str] = mapped_column(String(10), default="market", nullable=False)

    # 价格数量
    trigger_price: Mapped[float] = mapped_column(Float, nullable=False)
    order_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    filled_price: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    amount: Mapped[float] = mapped_column(Float, nullable=False)
    shares: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    fee: Mapped[float] = mapped_column(Float, default=0.0)

    # 状态
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    broker_order_id: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    error_msg: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # 风控信息
    risk_check_passed: Mapped[bool] = mapped_column(Boolean, default=False)
    risk_check_detail: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=datetime.utcnow, onupdate=datetime.utcnow)
    filled_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)

    # 关系
    user = relationship("User", back_populates="orders")
    strategy = relationship("Strategy", back_populates="orders")

    __table_args__ = (
        Index("idx_user_status", "user_id", "status"),
        Index("idx_strategy_status", "strategy_id", "status"),
    )
