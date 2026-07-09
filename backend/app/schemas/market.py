from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class ETFSearchResult(BaseModel):
    code: str = Field(..., description="ETF代码")
    name: str = Field(..., description="ETF名称")
    pinyin: Optional[str] = Field(None, description="拼音缩写")
    current_price: Optional[float] = Field(None, description="最新价")
    change_percent: Optional[float] = Field(None, description="涨跌幅(%)")


class MarketRealtimeData(BaseModel):
    code: str
    name: str
    current_price: float
    change: float
    change_percent: float
    open: float
    high: float
    low: float
    volume: int
    amount: float
    ma5: Optional[float] = None
    ma10: Optional[float] = None
    ma20: Optional[float] = None
    ma60: Optional[float] = None
    deviation_ma20: Optional[float] = None
    update_time: str


class KLineData(BaseModel):
    date: str
    open: float
    close: float
    high: float
    low: float
    volume: int
    amount: float
    ma5: Optional[float] = None
    ma10: Optional[float] = None
    ma20: Optional[float] = None
    ma60: Optional[float] = None
    ma120: Optional[float] = None
    ma250: Optional[float] = None
