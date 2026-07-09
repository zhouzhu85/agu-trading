from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.dependencies import get_db, get_current_user
from app.models.notification import Notification, DeviceToken
from app.services.notification_service import NotificationService

router = APIRouter()


class RegisterDeviceRequest(BaseModel):
    device_token: str
    platform: str  # ios / android / expo


@router.post("/register-device", summary="注册设备Token")
async def register_device(
    request: RegisterDeviceRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """注册设备Token（用于推送通知）"""
    device = await NotificationService.register_device(
        db=db,
        user_id=current_user["user_id"],
        token=request.device_token,
        platform=request.platform,
    )
    await db.commit()

    return {"message": "设备注册成功", "device_id": device.id}



@router.get("/list", summary="获取通知列表")
async def get_notifications(
    limit: int = 50,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取当前用户的通知列表"""
    notifications = await NotificationService.get_user_notifications(
        db=db,
        user_id=current_user["user_id"],
        limit=limit,
    )

    return [
        {
            "id": n.id,
            "title": n.title,
            "body": n.body,
            "type": n.type,
            "is_read": n.is_read,
            "data": n.data,
            "created_at": n.created_at.isoformat(),
        }
        for n in notifications
    ]


@router.post("/read/{notification_id}", summary="标记通知为已读")
async def mark_as_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """标记通知为已读"""
    await NotificationService.mark_as_read(
        db=db,
        notification_id=notification_id,
        user_id=current_user["user_id"],
    )
    await db.commit()

    return {"message": "已标记为已读"}


@router.post("/read-all", summary="标记全部通知为已读")
async def mark_all_as_read(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """标记全部通知为已读"""
    # 批量更新
    notifications = await NotificationService.get_user_notifications(
        db=db,
        user_id=current_user["user_id"],
        limit=1000,
    )

    for n in notifications:
        n.is_read = True
        n.read_at = datetime.utcnow()

    await db.commit()

    return {"message": "已全部标记为已读"}


@router.get("/unread-count", summary="获取未读通知数量")
async def get_unread_count(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取未读通知数量"""
    from sqlalchemy import func

    result = await db.execute(
        select(func.count(Notification.id)).where(
            Notification.user_id == current_user["user_id"],
            Notification.is_read == False,
        )
    )
    count = result.scalar() or 0

    return {"unread_count": count}
