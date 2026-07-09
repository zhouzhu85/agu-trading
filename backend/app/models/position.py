import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import String, Float, ForeignKey, Index, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.dependencies import Base


class Position(Base):
    __tablename__ = "positions"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    strategy_id: Mapped[str] = mapped_column(String(36), ForeignKey("strategies.id"), nullable=False, index=True)

    # 持仓信息
    etf_code: Mapped[str] = mapped_column(String(10), nullable=False)
    etf_name: Mapped[str] = mapped_column(String(50), nullable=False)
    shares: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    avg_cost: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    total_invested: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)

    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=datetime.utcnow, onupdate=datetime.utcnow)

    # 关系
    user = relationship("User", back_populates="positions")
    strategy = relationship("Strategy", back_populates="positions")

    __table_args__ = (
        Index("idx_user_etf", "user_id", "etf_code"),
        Index("idx_strategy_etf", "strategy_id", "etf_code"),
    )
