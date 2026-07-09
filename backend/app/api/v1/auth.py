from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.dependencies import get_db, get_current_user
from app.schemas.auth import (
    EmailCodeRequest,
    RegisterRequest,
    LoginRequest,
)
from app.services.auth_service import AuthService

router = APIRouter()


def _user_dict(user) -> dict:
    return {
        "id": str(user.id),
        "email": user.email,
        "phone": user.phone,
        "real_name": user.real_name,
        "risk_level": str(user.risk_level),
        "is_active": bool(user.is_active),
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }


def _login_dict(user, token: str, expires_in: int) -> dict:
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_in": expires_in,
        "user": _user_dict(user),
    }


# ── 邮箱验证码 ──

@router.post("/email/send", summary="发送邮箱验证码")
async def send_email_code(
    req: EmailCodeRequest,
    db: AsyncSession = Depends(get_db),
):
    _, success = await AuthService.send_email_code(req.email)
    if not success:
        raise HTTPException(status_code=500, detail="验证码发送失败")
    return {"message": "验证码已发送"}


# ── 注册 ──

@router.post("/register", summary="邮箱注册")
async def register(
    req: RegisterRequest,
    db: AsyncSession = Depends(get_db),
):
    if not await AuthService.verify_email_code(req.email, req.code):
        raise HTTPException(status_code=400, detail="验证码错误或已过期")

    try:
        user = await AuthService.register_user(db, req.email, req.password)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    await db.commit()

    token, expires_in = AuthService.create_access_token(user.id, user.email)
    return _login_dict(user, token, expires_in)


# ── 登录 ──

@router.post("/login", summary="邮箱登录")
async def login(
    req: LoginRequest,
    db: AsyncSession = Depends(get_db),
):
    user = await AuthService.get_user_by_email(db, req.email)
    if not user:
        raise HTTPException(status_code=400, detail="邮箱未注册")
    if not user.password_hash:
        raise HTTPException(status_code=400, detail="该账号未设置密码")
    if not AuthService.verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=400, detail="密码错误")

    if not await AuthService.verify_email_code(req.email, req.code):
        raise HTTPException(status_code=400, detail="验证码错误或已过期")

    await db.commit()

    token, expires_in = AuthService.create_access_token(user.id, user.email)
    return _login_dict(user, token, expires_in)


# ── 获取当前用户 ──

@router.get("/me", summary="获取当前用户信息")
async def get_me(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    from app.models.user import User

    result = await db.execute(select(User).where(User.id == current_user["user_id"]))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    return _user_dict(user)
