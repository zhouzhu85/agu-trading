import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import String, Float, Integer, Text, ForeignKey, Index, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.dependencies import Base


class Signal(Base):
    __tablename__ = "signals"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    strategy_id: Mapped[str] = mapped_column(String(36), ForeignKey("strategies.id"), nullable=False, index=True)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)

    # 信号信息
    signal_type: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    deviation: Mapped[float] = mapped_column(Float, nullable=False)
    current_price: Mapped[float] = mapped_column(Float, nullable=False)
    ma_value: Mapped[float] = mapped_column(Float, nullable=False)

    # 处理状态
    processed: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    order_id: Mapped[Optional[str]] = mapped_column(String(36), nullable=True)

    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)

    # 关系
    strategy = relationship("Strategy", back_populates="signals")
    user = relationship("User")

    __table_args__ = (
        Index("idx_strategy_processed", "strategy_id", "processed"),
        Index("idx_created_at", "created_at"),
    )
