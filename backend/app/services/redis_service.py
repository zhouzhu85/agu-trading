"""
Redis 服务封装
- 提供异步 Redis 客户端单例
- 提供邮箱验证码专用的存/取/删方法
- Redis 不可用时回退到内存字典（仅开发阶段兜底，生产环境应确保 Redis 可用）
"""
import logging
from datetime import datetime, timedelta
from typing import Optional

from app.config import settings

logger = logging.getLogger(__name__)

# 开发回退：Redis 未启动时临时存储验证码
_local_fallback: dict[str, dict] = {}


class RedisService:
    """Redis 客户端管理器"""

    _client: Optional[object] = None
    _available: Optional[bool] = None

    @classmethod
    async def get_client(cls):
        """获取 Redis 异步客户端（带可用性探测）"""
        if cls._available is None:
            try:
                import redis.asyncio as redis

                cls._client = redis.from_url(
                    settings.REDIS_URL,
                    decode_responses=True,
                )
                await cls._client.ping()
                cls._available = True
                logger.info("Redis 连接成功")
            except Exception as e:
                cls._available = False
                cls._client = None
                logger.warning(
                    f"Redis 连接失败，邮箱验证码将使用内存回退（请勿用于生产）: {e}"
                )

        if cls._available:
            return cls._client
        return None


async def set_email_code(email: str, code: str, expire_seconds: int = 300) -> bool:
    """存储邮箱验证码，默认有效期 5 分钟"""
    client = await RedisService.get_client()
    if client is not None:
        try:
            await client.setex(f"email:code:{email}", expire_seconds, code)
            return True
        except Exception as e:
            logger.warning(f"Redis 写入验证码失败，使用内存回退: {e}")

    _local_fallback[email] = {
        "code": code,
        "expire_at": datetime.utcnow() + timedelta(seconds=expire_seconds),
    }
    return True


async def get_email_code(email: str) -> Optional[str]:
    """读取邮箱验证码（若已过期则返回 None）"""
    client = await RedisService.get_client()
    if client is not None:
        try:
            return await client.get(f"email:code:{email}")
        except Exception as e:
            logger.warning(f"Redis 读取验证码失败，使用内存回退: {e}")

    record = _local_fallback.get(email)
    if not record:
        return None
    if datetime.utcnow() > record["expire_at"]:
        _local_fallback.pop(email, None)
        return None
    return record["code"]


async def delete_email_code(email: str):
    """删除邮箱验证码"""
    client = await RedisService.get_client()
    if client is not None:
        try:
            await client.delete(f"email:code:{email}")
            return
        except Exception as e:
            logger.warning(f"Redis 删除验证码失败: {e}")

    _local_fallback.pop(email, None)


# ── 向后兼容别名 ──
set_sms_code = set_email_code
get_sms_code = get_email_code
delete_sms_code = delete_email_code
