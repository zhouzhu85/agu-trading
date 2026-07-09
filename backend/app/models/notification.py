import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import String, Text, Boolean
from sqlalchemy.orm import Mapped, mapped_column

from app.dependencies import Base


class DeviceToken(Base):
    """设备Token表（用于推送通知）"""
    __tablename__ = "device_tokens"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    token: Mapped[str] = mapped_column(Text, nullable=False)
    platform: Mapped[str] = mapped_column(String(20), nullable=False)  # ios / android
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(default=datetime.utcnow, onupdate=datetime.utcnow)


class Notification(Base):
    """通知表"""
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid.uuid4())
    )
    user_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    type: Mapped[str] = mapped_column(String(50), nullable=False)  # trade / signal / system
    is_read: Mapped[bool] = mapped_column(Boolean, default=False)
    data: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # JSON data
    created_at: Mapped[datetime] = mapped_column(default=datetime.utcnow)
    read_at: Mapped[Optional[datetime]] = mapped_column(nullable=True)
