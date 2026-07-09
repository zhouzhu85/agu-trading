from pydantic import BaseModel, Field, EmailStr
from typing import Optional
from datetime import datetime


# ── 邮箱验证码 ──
class EmailCodeRequest(BaseModel):
    email: EmailStr = Field(..., description="邮箱地址")


class VerifyEmailCodeRequest(BaseModel):
    email: EmailStr = Field(..., description="邮箱地址")
    code: str = Field(..., description="验证码", min_length=4, max_length=6)


# ── 注册 ──
class RegisterRequest(BaseModel):
    email: EmailStr = Field(..., description="邮箱地址")
    password: str = Field(..., description="密码", min_length=6, max_length=128)
    code: str = Field(..., description="邮箱验证码", min_length=4, max_length=6)


# ── 登录 ──
class LoginRequest(BaseModel):
    email: EmailStr = Field(..., description="邮箱地址")
    password: str = Field(..., description="密码")
    code: str = Field(..., description="邮箱验证码", min_length=4, max_length=6)


# ── 第三方登录（保留向后兼容） ──
class AppleLoginRequest(BaseModel):
    identity_token: str = Field(..., description="Apple Identity Token")
    user_id: str = Field(..., description="Apple User ID")
    email: Optional[EmailStr] = Field(None, description="邮箱")
    full_name: Optional[str] = Field(None, description="全名")


class GoogleLoginRequest(BaseModel):
    id_token: str = Field(..., description="Google ID Token")


# ── 响应 ──
class UserInfoResponse(BaseModel):
    id: str
    email: str
    phone: Optional[str] = None
    real_name: Optional[str] = None
    risk_level: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserInfoResponse
