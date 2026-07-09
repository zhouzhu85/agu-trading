"""
通知服务
处理推送通知的发送和管理
"""
from typing import Optional, List
import logging
import json
from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.notification import DeviceToken, Notification
from app.utils.push import send_push_notification

logger = logging.getLogger(__name__)


class NotificationService:
    """通知服务类"""

    @staticmethod
    async def register_device(
        db: AsyncSession,
        user_id: str,
        token: str,
        platform: str,
    ):
        """注册设备Token"""
        # 检查是否已存在
        result = await db.execute(
            select(DeviceToken).where(
                DeviceToken.user_id == user_id,
                DeviceToken.token == token,
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            # 更新时间戳
            existing.updated_at = datetime.utcnow()
            await db.flush()
            return existing

        # 创建新记录
        device = DeviceToken(
            user_id=user_id,
            token=token,
            platform=platform,
        )
        db.add(device)
        await db.flush()
        return device

    @staticmethod
    async def send_notification(
        db: AsyncSession,
        user_id: str,
        title: str,
        body: str,
        notification_type: str,
        data: Optional[dict] = None,
    ):
        """发送通知"""
        # 保存通知到数据库
        notification = Notification(
            user_id=user_id,
            title=title,
            body=body,
            type=notification_type,
            data=json.dumps(data) if data else None,
        )
        db.add(notification)
        await db.flush()

        # 获取用户的设备Token
        result = await db.execute(
            select(DeviceToken).where(DeviceToken.user_id == user_id)
        )
        devices = result.scalars().all()

        # 发送推送通知，失效 Token 自动清理
        for device in devices:
            push_result = await send_push_notification(
                token=device.token,
                platform=device.platform,
                title=title,
                body=body,
                data=data,
            )
            if push_result.get("should_remove_token"):
                await db.delete(device)
                logger.info(f"已删除失效设备Token: {device.token[:16]}...")

        return notification

    # 统一推送入口已迁移至 app.utils.push.send_push_notification
    # 此处保留包装方法以兼容旧调用

    @staticmethod
    async def get_user_notifications(
        db: AsyncSession,
        user_id: str,
        limit: int = 50,
    ) -> List[Notification]:
        """获取用户通知列表"""
        result = await db.execute(
            select(Notification)
            .where(Notification.user_id == user_id)
            .order_by(Notification.created_at.desc())
            .limit(limit)
        )
        return result.scalars().all()

    @staticmethod
    async def mark_as_read(
        db: AsyncSession,
        notification_id: str,
        user_id: str,
    ):
        """标记通知为已读"""
        result = await db.execute(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == user_id,
            )
        )
        notification = result.scalar_one_or_none()
        if notification:
            notification.is_read = True
            notification.read_at = datetime.utcnow()
            await db.flush()

    @staticmethod
    async def notify_trade(
        db: AsyncSession,
        user_id: str,
        order,
    ):
        """交易通知"""
        title = "交易执行通知"
        body = f"{'买入' if order.direction == 'buy' else '卖出'} {order.etf_name} {order.amount}元"
        await NotificationService.send_notification(
            db=db,
            user_id=user_id,
            title=title,
            body=body,
            notification_type="trade",
            data={
                "order_id": str(order.id),
                "direction": order.direction,
                "etf_code": order.etf_code,
            },
        )

    @staticmethod
    async def notify_signal(
        db: AsyncSession,
        user_id: str,
        signal,
    ):
        """信号通知"""
        title = "交易信号提醒"
        body = f"{signal.etf_name} 触发{signal.signal_type}信号，偏离度 {signal.deviation:.2f}%"
        await NotificationService.send_notification(
            db=db,
            user_id=user_id,
            title=title,
            body=body,
            notification_type="signal",
            data={
                "signal_id": str(signal.id),
                "etf_code": signal.etf_code,
                "signal_type": signal.signal_type,
            },
        )
