"""
统一推送入口
- Android: FCM (Firebase Cloud Messaging)
- iOS: APNs (Apple Push Notification service)
- Expo: Expo Push Service（适用于 Expo Go / EAS Build）
未配置对应凭证时，仅记录日志，不影响业务。
"""
import logging
from typing import Optional

from app.utils.push.fcm import send_fcm
from app.utils.push.apns import send_apns
from app.utils.push.expo import send_expo

logger = logging.getLogger(__name__)


async def send_push_notification(
    token: str,
    platform: str,
    title: str,
    body: str,
    data: Optional[dict] = None,
) -> dict:
    """
    发送推送通知
    :return: {"success": bool, "should_remove_token": bool, "error": str}
    """
    platform = (platform or "").lower()
    try:
        if platform == "android":
            return await send_fcm(token, title, body, data)
        elif platform == "ios":
            return await send_apns(token, title, body, data)
        elif platform == "expo":
            return await send_expo(token, title, body, data)
        else:
            logger.warning(f"未知推送平台: {platform}，跳过推送")
            return {"success": False, "should_remove_token": False, "error": f"未知平台 {platform}"}
    except Exception as e:
        logger.error(f"发送推送通知失败: {e}")
        return {"success": False, "should_remove_token": False, "error": str(e)}

