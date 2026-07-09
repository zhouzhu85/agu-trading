from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class StrategyCreateRequest(BaseModel):
    etf_code: str = Field(..., description="ETF代码", example="510300")
    etf_name: str = Field(..., description="ETF名称", example="沪深300ETF")
    ma_period: int = Field(20, description="均线周期", ge=5, le=250)
    low_threshold: float = Field(-5.0, description="低位阈值(%)", ge=-30.0, le=0.0)
    deep_threshold: float = Field(-15.0, description="深度低位阈值(%)", ge=-30.0, le=-5.0)
    buy_amount: float = Field(1000.0, description="单次买入金额", ge=100.0)
    deep_multiplier: float = Field(2.0, description="深度低位加倍倍数", ge=1.0, le=5.0)
    daily_max: int = Field(3, description="每日最大买入次数", ge=1, le=10)
    total_limit: float = Field(50000.0, description="策略总资金上限", ge=1000.0)


class StrategyUpdateRequest(BaseModel):
    ma_period: Optional[int] = Field(None, ge=5, le=250)
    low_threshold: Optional[float] = Field(None, ge=-30.0, le=0.0)
    deep_threshold: Optional[float] = Field(None, ge=-30.0, le=-5.0)
    buy_amount: Optional[float] = Field(None, ge=100.0)
    deep_multiplier: Optional[float] = Field(None, ge=1.0, le=5.0)
    daily_max: Optional[int] = Field(None, ge=1, le=10)
    total_limit: Optional[float] = Field(None, ge=1000.0)
    status: Optional[str] = Field(None, description="状态: running/paused/stopped")


class StrategyResponse(BaseModel):
    id: str
    user_id: str
    etf_code: str
    etf_name: str
    ma_period: int
    low_threshold: float
    deep_threshold: float
    buy_amount: float
    deep_multiplier: float
    daily_max: int
    total_limit: float
    status: str
    total_invested: float
    today_trade_count: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class StrategyListResponse(BaseModel):
    items: list[StrategyResponse]
    total: int
