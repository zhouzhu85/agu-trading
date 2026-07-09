from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db, get_current_user
from app.services.backtest_service import BacktestService

router = APIRouter()


@router.post("/run/{strategy_id}", summary="执行回测")
async def run_backtest(
    strategy_id: str,
    period: str = Query("1y", description="回测周期: 1y/2y/3y"),
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """执行策略回测"""
    end_date = datetime.now().strftime("%Y-%m-%d")
    
    if period == "1y":
        start_date = (datetime.now() - timedelta(days=365)).strftime("%Y-%m-%d")
    elif period == "2y":
        start_date = (datetime.now() - timedelta(days=730)).strftime("%Y-%m-%d")
    else:
        start_date = (datetime.now() - timedelta(days=1095)).strftime("%Y-%m-%d")
    
    try:
        result = await BacktestService.run_backtest(
            db=db,
            strategy_id=strategy_id,
            start_date=start_date,
            end_date=end_date,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/presets", summary="获取回测预设")
async def get_backtest_presets():
    """获取常用回测预设配置"""
    return [
        {
            "name": "稳健型",
            "ma_period": 60,
            "low_threshold": -3.0,
            "deep_threshold": -10.0,
            "buy_amount": 500,
        },
        {
            "name": "平衡型",
            "ma_period": 20,
            "low_threshold": -5.0,
            "deep_threshold": -15.0,
            "buy_amount": 1000,
        },
        {
            "name": "进取型",
            "ma_period": 10,
            "low_threshold": -8.0,
            "deep_threshold": -20.0,
            "buy_amount": 2000,
        },
    ]
