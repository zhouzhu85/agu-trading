from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # 应用配置
    APP_NAME: str = "ETF量化交易系统"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # 数据库配置
    DATABASE_URL: str = "postgresql+asyncpg://agu_user:agu_password@localhost:5432/agu_trading"

    # Redis 配置
    REDIS_URL_OVERRIDE: Optional[str] = None  # 直接指定完整 URL（优先级最高）
    REDIS_HOST: str = "localhost"
    REDIS_PORT: int = 6379
    REDIS_PASSWORD: Optional[str] = None
    REDIS_DB: int = 0

    @property
    def REDIS_URL(self) -> str:
        if self.REDIS_URL_OVERRIDE:
            return self.REDIS_URL_OVERRIDE
        if self.REDIS_PASSWORD:
            return f"redis://:{self.REDIS_PASSWORD}@{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_DB}"
        return f"redis://{self.REDIS_HOST}:{self.REDIS_PORT}/{self.REDIS_DB}"

    # JWT 配置
    JWT_SECRET_KEY: str = "your-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7天

    # 短信配置（腾讯云 SMS）- 保留向后兼容
    SMS_CODE_LENGTH: int = 6
    SMS_CODE_EXPIRE_MINUTES: int = 5
    SMS_SECRET_ID: Optional[str] = None
    SMS_SECRET_KEY: Optional[str] = None
    SMS_APP_ID: Optional[str] = None
    SMS_SIGN_NAME: Optional[str] = None
    SMS_TEMPLATE_CODE: Optional[str] = None
    SMS_TEMPLATE_PARAM: str = "{code}"

    # 邮件验证码配置
    EMAIL_ENABLED: bool = False  # True 时通过 SMTP 实际发送邮件
    SMTP_HOST: str = "smtp.qq.com"
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM: str = "noreply@example.com"
    EMAIL_CODE_LENGTH: int = 6
    EMAIL_CODE_EXPIRE_MINUTES: int = 5

    # 实名认证配置（腾讯云 FaceID / 阿里云 CloudAuth）
    REAL_NAME_PROVIDER: Optional[str] = None  # tencent / aliyun / none
    REAL_NAME_APP_ID: Optional[str] = None    # 腾讯云 SecretId / 阿里云 AccessKeyId
    REAL_NAME_SECRET: Optional[str] = None    # 腾讯云 SecretKey / 阿里云 AccessKeySecret
    REAL_NAME_ENDPOINT: Optional[str] = None

    # 行情数据源配置
    MARKET_DATA_SOURCE: str = "akshare"  # akshare, tushare, eastmoney
    TUSHARE_TOKEN: Optional[str] = None

    # QMT 券商接口配置
    QMT_ENABLED: bool = False
    QMT_PATH: Optional[str] = ""  # QMT 客户端安装路径（XtQuant 可执行目录）
    QMT_ACCOUNT_ID: Optional[str] = None
    QMT_ACCOUNT_TYPE: str = "STOCK"  # STOCK, FUTURE, OPTION

    # 推送通知配置
    FCM_SERVER_KEY: Optional[str] = None
    APNS_KEY_PATH: Optional[str] = None
    APNS_KEY_ID: Optional[str] = None
    APNS_TEAM_ID: Optional[str] = None
    APNS_BUNDLE_ID: Optional[str] = None

    # CORS 配置
    CORS_ORIGINS: list[str] = ["*"]

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
