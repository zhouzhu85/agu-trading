"""
FCM (Firebase Cloud Messaging) 推送实现
使用 FCM Legacy HTTP API（Server Key 方式），兼容大多数现有 React Native 项目。
如需迁移到 FCM HTTP v1，请配置服务账号并改用 firebase-admin。
"""
import logging
from typing import Optional

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

FCM_LEGACY_URL = "https://fcm.googleapis.com/fcm/send"


async def send_fcm(
    token: str,
    title: str,
    body: str,
    data: Optional[dict] = None,
) -> dict:
    """
    发送 FCM 推送
    :return: {"success": bool, "should_remove_token": bool, "error": str}
    """
    server_key = settings.FCM_SERVER_KEY
    if not server_key:
        logger.info(f"[FCM] 未配置 FCM_SERVER_KEY，跳过推送: {title}")
        return {"success": False, "should_remove_token": False, "error": "FCM_SERVER_KEY 未配置"}

    payload = {
        "to": token,
        "priority": "high",
        "notification": {
            "title": title,
            "body": body,
            "sound": "default",
        },
        "data": data or {},
    }

    headers = {
        "Authorization": f"key={server_key}",
        "Content-Type": "application/json",
    }

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(FCM_LEGACY_URL, json=payload, headers=headers)

        if resp.status_code != 200:
            return {
                "success": False,
                "should_remove_token": False,
                "error": f"FCM HTTP {resp.status_code}: {resp.text}",
            }

        result = resp.json()
        failure = result.get("failure", 0)
        if failure == 0:
            logger.info(f"[FCM] 推送成功: {title}")
            return {"success": True, "should_remove_token": False, "error": ""}

        # 解析错误
        results = result.get("results", [])
        error_msg = "Unknown FCM error"
        should_remove = False
        if results:
            err = results[0].get("error", "")
            error_msg = err
            # InvalidRegistration / NotRegistered / MismatchSenderId 等说明 Token 已失效
            if err in ("InvalidRegistration", "NotRegistered", "MismatchSenderId"):
                should_remove = True

        logger.warning(f"[FCM] 推送失败: {error_msg}")
        return {
            "success": False,
            "should_remove_token": should_remove,
            "error": error_msg,
        }

    except Exception as e:
        logger.error(f"[FCM] 请求异常: {e}")
        return {"success": False, "should_remove_token": False, "error": str(e)}
