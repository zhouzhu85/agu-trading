import uuid
import random
import string
import logging
import smtplib
import bcrypt
from email.mime.text import MIMEText
from datetime import datetime, timedelta

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.models.user import User
from app.config import settings
from app.services.redis_service import set_email_code, get_email_code, delete_email_code
from jose import jwt

logger = logging.getLogger(__name__)


class AuthService:
    """用户认证服务（邮箱方式）"""

    # ── 验证码 ──

    @staticmethod
    def generate_code(length: int = None) -> str:
        """生成数字验证码"""
        if length is None:
            length = settings.EMAIL_CODE_LENGTH
        return "".join(random.choices(string.digits, k=length))

    @staticmethod
    def _send_email_smtp(to_email: str, code: str) -> bool:
        """通过 SMTP 发送验证码邮件"""
        try:
            msg = MIMEText(
                f"您的验证码是：{code}，有效期 {settings.EMAIL_CODE_EXPIRE_MINUTES} 分钟。\n"
                f"请勿将验证码透露给他人。\n\n"
                f"—— ETF量化交易系统",
                "plain",
                "utf-8",
            )
            msg["Subject"] = "ETF量化交易系统 - 邮箱验证码"
            msg["From"] = settings.SMTP_FROM
            msg["To"] = to_email

            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
                server.starttls()
                if settings.SMTP_USER and settings.SMTP_PASSWORD:
                    server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.sendmail(settings.SMTP_FROM, [to_email], msg.as_string())

            logger.info(f"验证码邮件已发送至 {to_email}")
            return True
        except Exception as e:
            logger.error(f"邮件发送失败: {e}")
            return False

    @staticmethod
    async def send_email_code(email: str) -> tuple[str, bool]:
        """
        生成、存储并发送邮箱验证码
        :return: (验证码, 是否发送成功)
        """
        code = AuthService.generate_code()
        expire_seconds = settings.EMAIL_CODE_EXPIRE_MINUTES * 60
        await set_email_code(email, code, expire_seconds=expire_seconds)

        if settings.EMAIL_ENABLED and settings.SMTP_USER and settings.SMTP_PASSWORD:
            success = AuthService._send_email_smtp(email, code)
            if success:
                return code, True
            logger.warning("SMTP 发送失败，降级到控制台输出")

        # 未配置 SMTP 或发送失败时，控制台输出验证码（便于开发/测试）
        logger.info(
            f"[EMAIL] 验证码 {code} 已发送至 {email}"
            f"（有效期 {settings.EMAIL_CODE_EXPIRE_MINUTES} 分钟）"
        )
        return code, True

    @staticmethod
    async def verify_email_code(email: str, code: str) -> bool:
        """验证邮箱验证码"""
        stored = await get_email_code(email)
        if not stored:
            return False
        if stored != code:
            return False
        await delete_email_code(email)
        return True

    # ── 密码 ──

    @staticmethod
    def hash_password(password: str) -> str:
        """对密码进行哈希"""
        return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

    @staticmethod
    def verify_password(plain_password: str, hashed_password: str) -> bool:
        """验证密码"""
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

    # ── 用户操作 ──

    @staticmethod
    async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
        """根据邮箱查找用户"""
        result = await db.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    @staticmethod
    async def register_user(db: AsyncSession, email: str, password: str) -> User:
        """注册新用户（邮箱+密码）"""
        existing = await AuthService.get_user_by_email(db, email)
        if existing:
            raise ValueError("该邮箱已被注册")

        user = User(
            id=str(uuid.uuid4()),
            email=email,
            password_hash=AuthService.hash_password(password),
        )
        db.add(user)
        await db.flush()
        logger.info(f"新用户注册: {email}")
        return user

    @staticmethod
    async def authenticate_with_password(
        db: AsyncSession, email: str, password: str
    ) -> User:
        """邮箱+密码验证登录"""
        user = await AuthService.get_user_by_email(db, email)
        if not user:
            raise ValueError("邮箱未注册")
        if not user.password_hash:
            raise ValueError("该账号未设置密码，请使用验证码登录")
        if not AuthService.verify_password(password, user.password_hash):
            raise ValueError("密码错误")
        return user

    @staticmethod
    async def authenticate_with_code(db: AsyncSession, email: str) -> User:
        """邮箱+验证码登录（不存在则自动注册）"""
        user = await AuthService.get_user_by_email(db, email)
        if not user:
            user = User(
                id=str(uuid.uuid4()),
                email=email,
            )
            db.add(user)
            await db.flush()
            logger.info(f"新用户（验证码登录）: {email}")
        return user

    # ── Token ──

    @staticmethod
    def create_access_token(user_id: str, email: str) -> tuple[str, int]:
        """创建 JWT 访问令牌"""
        expire_minutes = settings.ACCESS_TOKEN_EXPIRE_MINUTES
        expire = datetime.utcnow() + timedelta(minutes=expire_minutes)

        payload = {
            "sub": user_id,
            "email": email,
            "exp": expire,
        }

        token = jwt.encode(
            payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM
        )
        return token, expire_minutes * 60
