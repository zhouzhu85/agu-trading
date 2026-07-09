"""
Expo Push Service 推送通道
- 适用于 Expo Go 开发环境以及 EAS Build 后仍使用 Expo 托管推送Token的场景
- 文档：https://docs.expo.dev/push-notifications/sending-notifications/
未配置或网络异常时，仅记录日志，不影响业务。
"""
import logging
from typing import Optional

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"


async def send_expo(
    token: str,
    title: str,
    body: str,
    data: Optional[dict] = None,
) -> dict:
    """
    通过 Expo Push Service 发送通知
    :return: {"success": bool, "should_remove_token": bool, "error": str}
    """
    payload = {
        "to": token,
        "title": title,
        "body": body,
        "data": data or {},
        "sound": "default",
        "priority": "high",
    }

    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Accept-Encoding": "gzip, deflate",
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(EXPO_PUSH_URL, json=payload, headers=headers)
            response.raise_for_status()
            result = response.json()

        # Expo 返回的是一个数组，每个元素对应一个接收者
        details = result[0] if isinstance(result, list) and result else result
        error = details.get("details", {}).get("error") if isinstance(details, dict) else None

        # DeviceNotRegistered / InvalidCredentials 等错误应清理失效 Token
        should_remove = error in ("DeviceNotRegistered", "InvalidCredentials")

        if error:
            logger.warning(f"Expo 推送返回错误: {error}, token={token[:16]}...")
            return {"success": False, "should_remove_token": should_remove, "error": error}

        logger.info(f"Expo 推送已发送, token={token[:16]}...")
        return {"success": True, "should_remove_token": False, "error": ""}

    except httpx.HTTPStatusError as e:
        logger.error(f"Expo 推送 HTTP 错误: {e.response.status_code}, {e.response.text}")
        return {"success": False, "should_remove_token": False, "error": str(e)}
    except Exception as e:
        logger.error(f"Expo 推送失败: {e}")
        return {"success": False, "should_remove_token": False, "error": str(e)}
