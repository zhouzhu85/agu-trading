"""
定时任务调度器
使用 APScheduler 实现定时策略检测
"""
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger

from app.services.strategy_engine import engine_instance

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def strategy_check_job():
    """策略检测定时任务"""
    logger.info("执行策略检测任务")
    try:
        signals = await engine_instance.run_once()
        logger.info(f"策略检测完成，生成 {len(signals)} 个信号")
    except Exception as e:
        logger.error(f"策略检测任务失败: {e}")


def start_scheduler():
    """启动定时任务"""
    # 每分钟执行一次策略检测（盘中）
    scheduler.add_job(
        strategy_check_job,
        trigger=IntervalTrigger(minutes=1),
        id="strategy_check",
        name="策略信号检测",
        replace_existing=True,
    )
    scheduler.start()
    logger.info("定时任务已启动")


def stop_scheduler():
    """停止定时任务"""
    scheduler.shutdown()
    logger.info("定时任务已停止")
