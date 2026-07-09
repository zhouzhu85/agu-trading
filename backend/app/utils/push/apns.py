"""
APNs (Apple Push Notification service) 推送实现
使用 JWT 认证（.p8 私钥）+ HTTP/2 接口。
"""
import logging
import uuid
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional

import httpx
from jose import jwt

from app.config import settings

logger = logging.getLogger(__name__)

APNS_PROD_URL = "https://api.push.apple.com/3/device/"
APNS_SANDBOX_URL = "https://api.sandbox.push.apple.com/3/device/"


class APNsJWTCache:
    """缓存 APNs JWT（有效期 59 分钟，Apple 要求不超过 1 小时）"""

    _token: Optional[str] = None
    _expires_at: Optional[datetime] = None

    @classmethod
    def get_token(cls) -> Optional[str]:
        if cls._token and cls._expires_at and datetime.utcnow() < cls._expires_at:
            return cls._token
        return None

    @classmethod
    def set_token(cls, token: str):
        cls._token = token
        cls._expires_at = datetime.utcnow() + timedelta(minutes=59)


def _load_private_key() -> Optional[str]:
    """加载 APNs .p8 私钥文件内容"""
    key_path = settings.APNS_KEY_PATH
    if not key_path:
        return None
    try:
        return Path(key_path).read_text()
    except Exception as e:
        logger.error(f"[APNs] 读取私钥失败: {e}")
        return None


def _generate_jwt() -> Optional[str]:
    """生成 APNs JWT"""
    private_key = _load_private_key()
    key_id = settings.APNS_KEY_ID
    team_id = settings.APNS_TEAM_ID
    if not private_key or not key_id or not team_id:
        return None

    cached = APNsJWTCache.get_token()
    if cached:
        return cached

    now = datetime.utcnow()
    payload = {
        "iss": team_id,
        "iat": now,
        "exp": now + timedelta(minutes=59),
    }
    headers = {"alg": "ES256", "kid": key_id}
    token = jwt.encode(payload, private_key, algorithm="ES256", headers=headers)
    APNsJWTCache.set_token(token)
    return token


async def send_apns(
    token: str,
    title: str,
    body: str,
    data: Optional[dict] = None,
) -> dict:
    """
    发送 APNs 推送
    :return: {"success": bool, "should_remove_token": bool, "error": str}
    """
    bundle_id = settings.APNS_BUNDLE_ID
    if not bundle_id or not settings.APNS_KEY_PATH:
        logger.info("[APNs] 未配置 APNS_BUNDLE_ID 或 APNS_KEY_PATH，跳过推送")
        return {
            "success": False,
            "should_remove_token": False,
            "error": "APNs 配置不完整",
        }

    auth_token = _generate_jwt()
    if not auth_token:
        return {
            "success": False,
            "should_remove_token": False,
            "error": "APNs JWT 生成失败",
        }

    # 生产环境可用 APNS_PROD_URL；开发/内测用 sandbox
    apns_url = APNS_SANDBOX_URL if settings.DEBUG else APNS_PROD_URL
    url = f"{apns_url}{token}"

    payload = {
        "aps": {
            "alert": {"title": title, "body": body},
            "badge": 1,
            "sound": "default",
        },
        **(data or {}),
    }

    headers = {
        "authorization": f"bearer {auth_token}",
        "apns-topic": bundle_id,
        "apns-push-type": "alert",
        "apns-priority": "10",
        "apns-id": str(uuid.uuid4()),
    }

    try:
        # HTTP/2 是 APNs 推荐协议；若未安装 h2，httpx 会回退到 HTTP/1.1（可能失败）
        async with httpx.AsyncClient(http2=True, timeout=20.0) as client:
            resp = await client.post(url, json=payload, headers=headers)

        if resp.status_code == 200:
            logger.info(f"[APNs] 推送成功: {title}")
            return {"success": True, "should_remove_token": False, "error": ""}

        # 410 Gone / 404 Not Found 说明 Token 已失效
        should_remove = resp.status_code in (410, 404)
        error_text = resp.text or f"HTTP {resp.status_code}"
        logger.warning(f"[APNs] 推送失败: {error_text}")
        return {
            "success": False,
            "should_remove_token": should_remove,
            "error": error_text,
        }

    except Exception as e:
        logger.error(f"[APNs] 请求异常: {e}")
        return {"success": False, "should_remove_token": False, "error": str(e)}
