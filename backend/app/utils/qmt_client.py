"""
QMT 实盘客户端封装（基于 XtQuant API）

说明：
- QMT 的 Python 运行库（XtQuant）随 QMT 客户端一起安装，不在 PyPI 中。
- 本模块尝试动态导入 xtquant；若未安装，则 QMT 实盘功能不可用，
  BrokerService 会自动降级为模拟模式，不影响开发/测试。
- 不同 QMT 版本的 XtQuant API 名称可能略有差异，部署时请根据实际版本
  调整 place_order / cancel_order / query_* 等方法的参数。
"""
import asyncio
import logging
from datetime import datetime
from typing import Any, Dict, List, Optional

from app.config import settings

logger = logging.getLogger(__name__)

# 尝试导入 QMT XtQuant 运行库
try:
    from xtquant.xttrader import XtQuantTrader
    from xtquant import xtdata

    QMT_AVAILABLE = True
except ImportError as _e:
    XtQuantTrader = None
    xtdata = None
    QMT_AVAILABLE = False
    logger.warning(
        "未检测到 QMT XtQuant 运行库，QMT 实盘功能不可用。"
        "请安装 QMT 客户端并确保其 Python 路径可被当前环境引用。"
    )


class QMTRealClient:
    """QMT 实盘交易客户端"""

    def __init__(
        self,
        account_id: str,
        account_type: str = "STOCK",
        path: Optional[str] = None,
    ):
        self.account_id = account_id
        self.account_type = account_type
        self.path = path or getattr(settings, "QMT_PATH", "")
        self.trader: Optional[Any] = None
        self.connected = False

    # ------------------------------------------------------------------
    # 工具方法：同步 XtQuant 调用转异步，避免阻塞事件循环
    # ------------------------------------------------------------------
    async def _call(self, func, *args, **kwargs):
        """在线程池中执行同步 QMT API 调用"""
        return await asyncio.to_thread(func, *args, **kwargs)

    # ------------------------------------------------------------------
    # 连接 / 断开
    # ------------------------------------------------------------------
    async def connect(self) -> bool:
        if not QMT_AVAILABLE:
            raise RuntimeError("QMT XtQuant 运行库未安装")

        if self.connected:
            return True

        try:
            self.trader = XtQuantTrader(self.path, self.account_id)
            await self._call(self.trader.connect)
            self.connected = True
            logger.info(f"QMT 实盘连接成功: {self.account_id}")
            return True
        except Exception as e:
            logger.error(f"QMT 连接失败: {e}")
            self.connected = False
            raise

    async def disconnect(self):
        if self.trader and self.connected:
            try:
                await self._call(self.trader.disconnect)
            except Exception as e:
                logger.warning(f"QMT 断开连接时出错: {e}")
        self.connected = False
        self.trader = None

    # ------------------------------------------------------------------
    # 账户信息
    # ------------------------------------------------------------------
    async def get_account_info(self) -> Dict[str, Any]:
        await self.connect()
        try:
            asset = await self._call(
                self.trader.query_stock_asset, self.account_id
            )
            return {
                "account_id": getattr(asset, "account_id", self.account_id),
                "balance": float(getattr(asset, "total_asset", 0)),
                "available": float(getattr(asset, "cash", 0)),
                "frozen": float(getattr(asset, "frozen_cash", 0)),
                "market_value": float(getattr(asset, "market_value", 0)),
            }
        except Exception as e:
            logger.error(f"QMT 查询账户信息失败: {e}")
            raise

    # ------------------------------------------------------------------
    # 下单 / 撤单 / 查单
    # ------------------------------------------------------------------
    async def place_order(
        self,
        etf_code: str,
        direction: str,
        price: float,
        shares: int,
        order_type: str = "limit",
    ) -> Dict[str, Any]:
        """
        下 ETF 委托单
        direction: buy/sell
        order_type: market/limit
        """
        await self.connect()

        # 标准化代码格式（如 510300.SH）
        stock_code = self._normalize_code(etf_code)

        # 方向映射：QMT 中通常 23=买入，24=卖出（视版本可能不同）
        direction_map = {"buy": 23, "sell": 24}
        direction_code = direction_map.get(direction, 23)

        # 价格类型映射：QMT 中通常 0=限价，5=市价（视版本可能不同）
        price_type_map = {"limit": 0, "market": 5}
        price_type = price_type_map.get(order_type, 0)

        try:
            order_id = await self._call(
                self.trader.order_stock,
                self.account_id,
                stock_code,
                direction_code,
                int(shares),
                price_type,
                float(price),
                "etf_quant_strategy",  # strategy_name
                "etf_quant_order",      # order_remark
            )
            return {
                "order_id": str(order_id) if order_id else None,
                "status": "submitted" if order_id else "failed",
                "message": "订单已提交至 QMT" if order_id else "QMT 下单返回空",
            }
        except Exception as e:
            logger.error(f"QMT 下单失败: {e}")
            return {"order_id": None, "status": "failed", "message": f"QMT 下单失败: {e}"}

    async def cancel_order(self, order_id: str) -> Dict[str, Any]:
        await self.connect()
        try:
            await self._call(self.trader.cancel_order_stock, self.account_id, order_id)
            return {"status": "cancelled", "message": "撤单已提交"}
        except Exception as e:
            logger.error(f"QMT 撤单失败: {e}")
            return {"status": "failed", "message": f"QMT 撤单失败: {e}"}

    async def get_order_status(self, order_id: str) -> Dict[str, Any]:
        await self.connect()
        try:
            orders = await self._call(
                self.trader.query_stock_orders, self.account_id, ""
            )
            # orders 为 XtOrder 对象列表，按 order_id 匹配
            for order in orders or []:
                if str(getattr(order, "order_id", "")) == str(order_id):
                    return {
                        "order_id": order_id,
                        "status": self._map_order_status(
                            getattr(order, "order_status", -1)
                        ),
                        "filled_shares": int(getattr(order, "traded_qty", 0)),
                        "filled_price": float(getattr(order, "traded_price", 0)),
                        "message": "",
                    }
            return {
                "order_id": order_id,
                "status": "unknown",
                "filled_shares": 0,
                "filled_price": 0,
                "message": "未找到该订单",
            }
        except Exception as e:
            logger.error(f"QMT 查询订单状态失败: {e}")
            return {
                "order_id": order_id,
                "status": "unknown",
                "filled_shares": 0,
                "filled_price": 0,
                "message": str(e),
            }

    # ------------------------------------------------------------------
    # 持仓 / 成交
    # ------------------------------------------------------------------
    async def get_positions(self) -> List[Dict[str, Any]]:
        await self.connect()
        try:
            positions = await self._call(
                self.trader.query_stock_positions, self.account_id
            )
            result = []
            for pos in positions or []:
                result.append(
                    {
                        "etf_code": getattr(pos, "stock_code", ""),
                        "etf_name": getattr(pos, "stock_name", ""),
                        "shares": int(getattr(pos, "volume", 0)),
                        "avg_cost": float(getattr(pos, "open_price", 0)),
                        "current_price": float(getattr(pos, "last_price", 0)),
                        "market_value": float(getattr(pos, "market_value", 0)),
                    }
                )
            return result
        except Exception as e:
            logger.error(f"QMT 查询持仓失败: {e}")
            raise

    async def get_trades(
        self, start_date: Optional[str] = None, end_date: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        await self.connect()
        try:
            trades = await self._call(
                self.trader.query_stock_trades, self.account_id, ""
            )
            result = []
            for t in trades or []:
                traded_at = getattr(t, "traded_time", None)
                if start_date and traded_at and str(traded_at) < start_date:
                    continue
                if end_date and traded_at and str(traded_at) > end_date:
                    continue
                result.append(
                    {
                        "order_id": str(getattr(t, "order_id", "")),
                        "etf_code": getattr(t, "stock_code", ""),
                        "direction": self._map_direction(
                            getattr(t, "order_type", 0)
                        ),
                        "price": float(getattr(t, "traded_price", 0)),
                        "shares": int(getattr(t, "traded_qty", 0)),
                        "amount": float(getattr(t, "traded_amount", 0)),
                        "fee": float(getattr(t, "fee", 0)),
                        "traded_at": str(traded_at) if traded_at else None,
                    }
                )
            return result
        except Exception as e:
            logger.error(f"QMT 查询成交记录失败: {e}")
            raise

    # ------------------------------------------------------------------
    # 辅助转换
    # ------------------------------------------------------------------
    @staticmethod
    def _normalize_code(etf_code: str) -> str:
        """标准化 ETF 代码，例如 510300 -> 510300.SH"""
        code = etf_code.strip().upper()
        if "." in code:
            return code
        # 沪市 ETF 以 51/58/56 开头，深市以 15/16 开头
        if code.startswith(("51", "58", "56", "60")):
            return f"{code}.SH"
        return f"{code}.SZ"

    @staticmethod
    def _map_direction(order_type: int) -> str:
        """QMT 方向码 -> buy/sell"""
        # 23 通常为买入，24 为卖出
        return "buy" if order_type in (23,) else "sell"

    @staticmethod
    def _map_order_status(status: int) -> str:
        """QMT 订单状态码 -> 内部状态"""
        # QMT 订单状态常见取值（视版本可能不同）：
        # 0 未报, 1 待报, 2 已报, 3 已撤, 4 部成, 5 已成, 6 废单, 7 待撤...
        status_map = {
            0: "pending",
            1: "pending",
            2: "pending",
            3: "cancelled",
            4: "partial",
            5: "filled",
            6: "failed",
            7: "pending",
        }
        return status_map.get(int(status), "unknown")


def is_qmt_available() -> bool:
    """判断当前环境是否可导入 QMT XtQuant 运行库"""
    return QMT_AVAILABLE
