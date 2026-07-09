from fastapi import APIRouter, Query, HTTPException
from typing import Optional

from app.schemas.market import ETFSearchResult, MarketRealtimeData, KLineData
from app.services.market_service import MarketService

router = APIRouter()


@router.get("/search", response_model=list[ETFSearchResult], summary="搜索ETF")
async def search_etf(
    keyword: str = Query(..., description="搜索关键词（代码或名称）"),
):
    """搜索ETF基金"""
    results = await MarketService.search_etf(keyword)
    return results


@router.get("/realtime/{etf_code}", response_model=MarketRealtimeData, summary="获取实时行情")
async def get_realtime_data(
    etf_code: str,
):
    """获取ETF实时行情数据"""
    data = await MarketService.get_realtime_data(etf_code)
    if not data:
        raise HTTPException(status_code=404, detail="未找到该ETF")
    return data


@router.get("/kline/{etf_code}", response_model=list[KLineData], summary="获取K线数据")
async def get_kline_data(
    etf_code: str,
    period: str = Query("daily", description="周期: daily/weekly/monthly"),
    count: int = Query(250, description="数据条数", ge=30, le=1000),
):
    """获取ETF K线数据（含均线）"""
    data = await MarketService.get_kline_data(etf_code, period, count)
    return data


@router.get("/hot", summary="获取热门ETF")
async def get_hot_etf(
    limit: int = Query(20, description="数量限制"),
):
    """获取热门ETF列表"""
    results = await MarketService.search_etf("")
    return results[:limit]
