from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class OrderCreateRequest(BaseModel):
    strategy_id: str = Field(..., description="策略ID")
    etf_code: str = Field(..., description="ETF代码")
    direction: str = Field("buy", description="买卖方向: buy/sell")
    order_type: str = Field("market", description="订单类型: market/limit")
    price: Optional[float] = Field(None, description="委托价格（限价单必填）")
    amount: float = Field(..., description="委托金额")


class OrderResponse(BaseModel):
    id: str
    user_id: str
    strategy_id: str
    etf_code: str
    etf_name: str
    direction: str
    order_type: str
    trigger_price: float
    order_price: Optional[float]
    filled_price: Optional[float]
    amount: float
    shares: Optional[float]
    fee: float
    status: str
    broker_order_id: Optional[str]
    risk_check_passed: bool
    created_at: datetime
    updated_at: datetime
    filled_at: Optional[datetime]

    class Config:
        from_attributes = True


class PositionResponse(BaseModel):
    id: str
    etf_code: str
    etf_name: str
    shares: float
    avg_cost: float
    total_invested: float
    current_price: Optional[float]
    market_value: Optional[float]
    profit_loss: Optional[float]
    profit_loss_percent: Optional[float]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
