"""
实名认证工具
支持接入第三方实名 API（腾讯云/阿里云等），未配置时进行本地身份证格式校验。
"""
import logging
import re
from typing import Optional

from app.config import settings

logger = logging.getLogger(__name__)

# 腾讯云/阿里云 SDK 可选依赖
try:
    from tencentcloud.common import credential
    from tencentcloud.common.profile.client_profile import ClientProfile
    from tencentcloud.common.profile.http_profile import HttpProfile
    from tencentcloud.faceid.v20180301 import faceid_client, models

    TENCENT_FACEID_AVAILABLE = True
except ImportError:
    TENCENT_FACEID_AVAILABLE = False


# 身份证号码校验权重与映射表
ID_CARD_WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
ID_CARD_CHECK_MAP = ["1", "0", "X", "9", "8", "7", "6", "5", "4", "3", "2"]


def _validate_id_card_format(id_card: str) -> bool:
    """校验中国大陆身份证格式与最后一位校验码"""
    if not id_card or len(id_card) != 18:
        return False
    if not re.match(r"^\d{17}[\dXx]$", id_card):
        return False

    chars = list(id_card.upper())
    try:
        total = sum(int(chars[i]) * ID_CARD_WEIGHTS[i] for i in range(17))
    except ValueError:
        return False

    check = ID_CARD_CHECK_MAP[total % 11]
    return chars[17] == check


async def _verify_tencent(real_name: str, id_card: str) -> dict:
    """腾讯云人脸核身/实名认证（可选，未安装 SDK 则回退）"""
    if not TENCENT_FACEID_AVAILABLE:
        return {
            "success": False,
            "message": "腾讯云 FaceID SDK 未安装",
            "provider": "tencent",
        }

    try:
        cred = credential.Credential(
            settings.REAL_NAME_APP_ID or "", settings.REAL_NAME_SECRET or ""
        )
        http_profile = HttpProfile()
        http_profile.endpoint = settings.REAL_NAME_ENDPOINT or "faceid.tencentcloudapi.com"
        client_profile = ClientProfile()
        client_profile.httpProfile = http_profile
        client = faceid_client.FaceidClient(cred, "ap-guangzhou", client_profile)

        req = models.IdCardVerificationRequest()
        req.IdCard = id_card
        req.Name = real_name
        resp = client.IdCardVerification(req)
        result = resp.to_json_string()
        logger.info(f"腾讯云实名认证结果: {result}")
        return {
            "success": True,
            "message": "实名认证通过",
            "provider": "tencent",
            "raw": result,
        }
    except Exception as e:
        logger.error(f"腾讯云实名认证失败: {e}")
        return {
            "success": False,
            "message": f"实名认证接口调用失败: {e}",
            "provider": "tencent",
        }


async def verify_real_name(real_name: str, id_card: str) -> dict:
    """
    实名认证入口
    - 先进行本地格式校验
    - 若配置了第三方 provider，调用对应接口
    - 未配置则本地校验通过后视为通过（并记录日志）
    """
    real_name = real_name.strip()
    id_card = id_card.strip().upper()

    if not real_name or len(real_name) < 2:
        return {"success": False, "message": "姓名格式错误"}

    if not _validate_id_card_format(id_card):
        return {"success": False, "message": "身份证号格式或校验码错误"}

    provider = (settings.REAL_NAME_PROVIDER or "").lower()
    if provider == "tencent":
        return await _verify_tencent(real_name, id_card)
    elif provider == "aliyun":
        # 阿里云认证可在此扩展
        logger.warning("阿里云实名认证暂未实现，已回退到本地校验")
    elif provider and provider != "none":
        logger.warning(f"未知的实名认证 provider: {provider}，已回退到本地校验")

    logger.info(f"未配置第三方实名认证，本地校验通过: {real_name} {id_card[:6]}********{id_card[-4:]}")
    return {
        "success": True,
        "message": "本地实名校验通过",
        "provider": "local",
    }
