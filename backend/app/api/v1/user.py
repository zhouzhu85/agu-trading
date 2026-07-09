from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from app.dependencies import get_db, get_current_user
from app.models.user import User
from app.models.user_settings import UserSettings, default_notification_settings
from app.utils.realname import verify_real_name
from app.utils.qmt_client import QMTRealClient, is_qmt_available

router = APIRouter()


# 请求模型
class RealNameAuthRequest(BaseModel):
    real_name: str
    id_card: str


class RiskAnswerRequest(BaseModel):
    answers: list[int]  # 10个问题的答案，每个答案 1-5 分


class BrokerBindingRequest(BaseModel):
    broker_account: str
    broker_type: str = "qmt"  # qmt / simulated
    broker_password: str = ""  # 可选，加密存储


# 请求模型
class RealNameAuthRequest(BaseModel):
    real_name: str
    id_card: str


class RiskAnswerRequest(BaseModel):
    answers: list[int]  # 10个问题的答案，每个答案 1-5 分


class RiskAssessmentResponse(BaseModel):
    risk_level: str
    score: int
    description: str


# 风险测评问题
RISK_QUESTIONS = [
    {"question": "您的年龄范围是？", "options": ["<18岁", "18-30岁", "31-50岁", "51-65岁", ">65岁"]},
    {"question": "您的投资经验有多少年？", "options": ["无", "1-3年", "3-5年", "5-10年", ">10年"]},
    {"question": "您的投资目的是？", "options": ["资产保值", "稳健增长", "平衡收益", "资本增值", "高风险高收益"]},
    {"question": "您的可投资资产占净资产比例？", "options": ["<10%", "10-30%", "30-50%", "50-70%", ">70%"]},
    {"question": "您能承受的最大亏损比例是？", "options": ["不能亏损", "<5%", "5-10%", "10-30%", ">30%"]},
    {"question": "如果投资亏损10%，您会？", "options": ["立即卖出", "考虑卖出", "继续持有", "逢低加仓", "大幅加仓"]},
    {"question": "您更倾向于哪种投资？", "options": ["银行存款", "债券基金", "混合基金", "股票基金", "个股/期货"]},
    {"question": "您的收入稳定性如何？", "options": ["不稳定", "较不稳定", "一般", "较稳定", "非常稳定"]},
    {"question": "您对投资知识的了解程度？", "options": ["完全不懂", "了解一点", "一般了解", "比较了解", "非常专业"]},
    {"question": "您的投资期限偏好是？", "options": ["<1年", "1-3年", "3-5年", "5-10年", ">10年"]},
]

# 风险等级映射
RISK_LEVEL_MAP = {
    (0, 15): ("conservative", "保守型", "风险承受能力极低，建议投资低风险产品"),
    (16, 25): ("stable", "稳健型", "风险承受能力较低，建议投资中低风险产品"),
    (26, 35): ("balanced", "平衡型", "风险承受能力中等，建议投资中等风险产品"),
    (36, 45): ("aggressive", "进取型", "风险承受能力较高，可适当投资高风险产品"),
    (46, 50): ("radical", "激进型", "风险承受能力极高，可投资高风险高收益产品"),
}


@router.get("/risk-questions", summary="获取风险测评问题")
async def get_risk_questions():
    """获取风险测评的10个问题"""
    return {
        "questions": [
            {
                "id": idx,
                "question": q["question"],
                "options": q["options"]
            }
            for idx, q in enumerate(RISK_QUESTIONS)
        ]
    }


@router.post("/real-name-auth", summary="实名认证")
async def real_name_auth(
    req: RealNameAuthRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """实名认证（姓名+身份证号）"""
    # 查询用户
    result = await db.execute(
        select(User).where(User.id == current_user["user_id"])
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    # 调用实名认证（本地校验 + 可选第三方 API）
    verify_result = await verify_real_name(req.real_name, req.id_card)
    if not verify_result["success"]:
        raise HTTPException(status_code=400, detail=verify_result["message"])

    # 更新用户信息
    user.real_name = req.real_name
    user.id_card = req.id_card
    await db.commit()

    return {
        "message": "实名认证成功",
        "provider": verify_result.get("provider", "local"),
        "real_name": req.real_name,
        "id_card": req.id_card[:6] + "********" + req.id_card[-4:],
    }


@router.post("/risk-assessment", response_model=RiskAssessmentResponse, summary="提交风险测评")
async def submit_risk_assessment(
    req: RiskAnswerRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """提交风险测评答案"""
    if len(req.answers) != 10:
        raise HTTPException(status_code=400, detail="需要回答全部10个问题")

    # 计算总分
    total_score = sum(req.answers)

    # 确定风险等级
    risk_level = "untested"
    description = ""
    for (min_score, max_score), (level, name, desc) in RISK_LEVEL_MAP.items():
        if min_score <= total_score <= max_score:
            risk_level = level
            description = f"{name}：{desc}"
            break

    # 更新用户风险等级
    result = await db.execute(
        select(User).where(User.id == current_user["user_id"])
    )
    user = result.scalar_one_or_none()
    if user:
        user.risk_level = risk_level
        await db.commit()

    return RiskAssessmentResponse(
        risk_level=risk_level,
        score=total_score,
        description=description
    )


@router.get("/profile", summary="获取用户完整信息")
async def get_user_profile(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取用户完整信息（包括实名状态、风险等级）"""
    result = await db.execute(
        select(User).where(User.id == current_user["user_id"])
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    return {
        "id": user.id,
        "phone": user.phone,
        "real_name": user.real_name,
        "id_card": user.id_card[:6] + "********" + user.id_card[-4:] if user.id_card else None,
        "is_real_name_verified": bool(user.real_name and user.id_card),
        "risk_level": user.risk_level,
        "risk_level_name": {
            "untested": "未测评",
            "conservative": "保守型",
            "stable": "稳健型",
            "balanced": "平衡型",
            "aggressive": "进取型",
            "radical": "激进型"
        }.get(user.risk_level, "未测评"),
        "apple_id": user.apple_id,
        "google_id": user.google_id,
        "broker_account": user.broker_account,
        "broker_type": user.broker_type,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat(),
    }


@router.post("/broker-binding", summary="券商账户绑定")
async def bind_broker(
    req: BrokerBindingRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """绑定券商账户（QMT）"""
    # 查询用户
    result = await db.execute(
        select(User).where(User.id == current_user["user_id"])
    )
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    # 校验券商账户连通性（QMT 模式）
    if req.broker_type == "qmt":
        if not is_qmt_available():
            logger.warning("QMT 运行库未安装，跳过账户连通性校验")
        else:
            try:
                client = QMTRealClient(account_id=req.broker_account)
                await client.connect()
                await client.get_account_info()
            except Exception as e:
                raise HTTPException(
                    status_code=400,
                    detail=f"券商账户验证失败：{e}",
                )

    user.broker_account = req.broker_account
    user.broker_type = req.broker_type

    # 注意：生产环境需要加密存储密码
    # from app.utils.encryption import encrypt_password
    # encrypted_password = encrypt_password(req.broker_password)
    # user.broker_password = encrypted_password

    await db.commit()

    return {
        "message": "券商账户绑定成功",
        "broker_account": req.broker_account,
        "broker_type": req.broker_type,
        "verified": req.broker_type != "qmt" or is_qmt_available(),
    }


@router.get("/broker/status", summary="查询券商连接状态")
async def get_broker_status(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """查询券商连接状态"""
    from app.services.broker_service import get_broker_service

    try:
        broker = await get_broker_service()
        account_info = await broker.get_account_info()

        return {
            "connected": broker.is_connected,
            "broker_type": broker.broker_type,
            "account_info": account_info,
        }
    except Exception as e:
        return {
            "connected": False,
            "error": str(e),
        }


# ---------------------------------------------------------------------------
# 用户个性化设置（全局风控设置 + 通知设置）
# ---------------------------------------------------------------------------

class RiskSettingsRequest(BaseModel):
    circuit_breaker: bool = True
    daily_limit: float = 100000.0
    single_max: float = 50000.0
    intraday_max: float = 200000.0
    max_strategies: int = 20


class NotificationSettingsRequest(BaseModel):
    settings: dict = {}


async def _get_or_create_settings(user_id: str, db: AsyncSession) -> UserSettings:
    """获取（或创建）当前用户的设置行"""
    result = await db.execute(
        select(UserSettings).where(UserSettings.user_id == user_id)
    )
    row = result.scalar_one_or_none()
    if row is None:
        row = UserSettings(user_id=user_id)
        db.add(row)
        await db.flush()
    return row


@router.get("/risk-settings", summary="获取全局风控设置")
async def get_risk_settings(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取当前用户的全局风控设置"""
    row = await _get_or_create_settings(current_user["user_id"], db)
    return {
        "circuit_breaker": row.circuit_breaker,
        "daily_limit": row.daily_limit,
        "single_max": row.single_max,
        "intraday_max": row.intraday_max,
        "max_strategies": row.max_strategies,
    }


@router.put("/risk-settings", summary="更新全局风控设置")
async def update_risk_settings(
    req: RiskSettingsRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """更新当前用户的全局风控设置"""
    row = await _get_or_create_settings(current_user["user_id"], db)
    row.circuit_breaker = req.circuit_breaker
    row.daily_limit = req.daily_limit
    row.single_max = req.single_max
    row.intraday_max = req.intraday_max
    row.max_strategies = req.max_strategies
    await db.commit()
    return {
        "message": "风控设置已保存",
        "circuit_breaker": row.circuit_breaker,
        "daily_limit": row.daily_limit,
        "single_max": row.single_max,
        "intraday_max": row.intraday_max,
        "max_strategies": row.max_strategies,
    }


@router.get("/notification-settings", summary="获取通知设置")
async def get_notification_settings(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """获取当前用户的通知设置"""
    row = await _get_or_create_settings(current_user["user_id"], db)
    settings = row.notification_settings or default_notification_settings()
    return {"settings": settings}


@router.put("/notification-settings", summary="更新通知设置")
async def update_notification_settings(
    req: NotificationSettingsRequest,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """更新当前用户的通知设置（与默认值合并，保证字段完整）"""
    row = await _get_or_create_settings(current_user["user_id"], db)
    merged = {**default_notification_settings(), **(req.settings or {})}
    row.notification_settings = merged
    await db.commit()
    return {"message": "通知设置已保存", "settings": merged}
