from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import ORJSONResponse
import orjson
import numpy as np
import pandas as pd
from datetime import datetime

from app.config import settings
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from app.models import Base


# 自定义 JSON 序列化：处理 numpy/pandas/datetime 类型
def _convert_numpy(obj):
    """递归转换 numpy/pandas 类型为 Python 原生类型"""
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating,)):
        return float(obj)
    if isinstance(obj, np.bool_):
        return bool(obj)
    if isinstance(obj, np.ndarray):
        return [_convert_numpy(x) for x in obj.tolist()]
    if isinstance(obj, pd.Timestamp):
        return obj.isoformat()
    if isinstance(obj, datetime):
        return obj.isoformat()
    if isinstance(obj, pd.DataFrame):
        return obj.to_dict(orient="records")
    if isinstance(obj, dict):
        return {k: _convert_numpy(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_convert_numpy(x) for x in obj]
    if hasattr(obj, "tolist"):
        return obj.tolist()
    return obj


def _default_serializer(obj):
    return _convert_numpy(obj)


# Monkey-patch FastAPI 的 jsonable_encoder，处理 numpy/pandas 类型
import fastapi.encoders
_original_jsonable_encoder = fastapi.encoders.jsonable_encoder

def _patched_jsonable_encoder(obj, *args, **kwargs):
    obj = _convert_numpy(obj)
    return _original_jsonable_encoder(obj, *args, **kwargs)

fastapi.encoders.jsonable_encoder = _patched_jsonable_encoder


def _orjson_serializer(obj):
    # orjson 只能处理基本类型，先用 default 转换
    return orjson.dumps(obj, default=_default_serializer).decode("utf-8")


class CustomJSONResponse(ORJSONResponse):
    def render(self, content) -> bytes:
        return orjson.dumps(
            content,
            default=_default_serializer,
            option=orjson.OPT_SERIALIZE_NUMPY | orjson.OPT_NAIVE_UTC,
        )

# 创建数据库引擎
engine = create_async_engine(settings.DATABASE_URL, echo=True)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="ETF量化交易系统后端API服务",
    openapi_url="/api/v1/openapi.json",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    default_response_class=CustomJSONResponse,
)

# CORS 配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {
        "app": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "running",
    }


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


# 导入路由
from app.api.v1 import auth, user, strategy, market, signal, trade, backtest, notification

app.include_router(auth.router, prefix="/api/v1/auth", tags=["认证"])
app.include_router(user.router, prefix="/api/v1/user", tags=["用户"])
app.include_router(strategy.router, prefix="/api/v1/strategy", tags=["策略"])
app.include_router(market.router, prefix="/api/v1/market", tags=["行情"])
app.include_router(signal.router, prefix="/api/v1/signal", tags=["信号"])
app.include_router(trade.router, prefix="/api/v1/trade", tags=["交易"])
app.include_router(backtest.router, prefix="/api/v1/backtest", tags=["回测"])
app.include_router(notification.router, prefix="/api/v1/notification", tags=["通知"])


@app.on_event("startup")
async def startup_event():
    """应用启动时执行"""
    # 创建数据库表
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    # 启动调度器
    from app.services.scheduler import start_scheduler
    start_scheduler()

    # 后台预热行情缓存（不阻塞启动，预热完成后行情接口秒回）
    import asyncio
    from app.services.market_service import MarketService
    asyncio.create_task(MarketService._get_spot_df())
    # 后台预热主流ETF的K线缓存，避免前端首拉K线时再遇东方财富断连
    asyncio.create_task(MarketService.warmup_kline_cache())


@app.on_event("shutdown")
async def shutdown_event():
    """应用关闭时执行"""
    from app.services.scheduler import stop_scheduler
    stop_scheduler()
