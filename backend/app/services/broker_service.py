"""
券商接口服务
- simulated：模拟交易（默认，无需安装任何券商客户端）
- qmt：QMT 实盘交易（需安装 QMT 客户端及其 XtQuant Python 运行库）
"""
import random
import uuid
from datetime import datetime
from typing import Optional, Dict, Any, List
import logging

from app.config import settings

logger = logging.getLogger(__name__)


class BrokerService:
    """
    券商接口服务
    QMT 模式下会尝试加载 app.utils.qmt_client.QMTRealClient；
    若当前环境未安装 XtQuant，则自动降级为模拟模式，确保开发/测试可用。
    """

    def __init__(self, broker_type: str = "simulated", config: Optional[Dict] = None):
        """
        初始化券商接口
        :param broker_type: 券商类型 qmt / simulated
        :param config: 配置信息 {account, password, server_url}
        """
        self.broker_type = broker_type
        self.config = config or {}
        self.is_connected = False
        self.account: Optional[Dict[str, Any]] = None
        self._qmt_client: Optional[Any] = None
        self._qmt_available: Optional[bool] = None

    # ------------------------------------------------------------------
    # 连接管理
    # ------------------------------------------------------------------
    async def connect(self) -> bool:
        if self.is_connected:
            return True

        if self.broker_type == "qmt":
            client = self._get_qmt_client()
            if client is None:
                logger.warning("QMT 运行库不可用，降级为模拟模式")
                self.broker_type = "simulated"
            else:
                try:
                    await client.connect()
                    self.is_connected = True
                    self.account = await client.get_account_info()
                    return True
                except Exception as e:
                    logger.error(f"QMT 连接失败，降级为模拟模式: {e}")
                    self.broker_type = "simulated"

        # 模拟模式兜底
        self.is_connected = True
        self.account = {
            "account_id": self.config.get("account", "SIM001"),
            "balance": 100000.0,
            "available": 100000.0,
            "frozen": 0.0,
            "market_value": 0.0,
        }
        logger.info(f"模拟券商接口连接成功: {self.account['account_id']}")
        return True

    async def disconnect(self):
        if self._qmt_client and self.broker_type == "qmt":
            try:
                await self._qmt_client.disconnect()
            except Exception as e:
                logger.warning(f"QMT 断开连接出错: {e}")
        self.is_connected = False
        self.account = None
        logger.info("券商接口已断开")

    def _get_qmt_client(self) -> Optional[Any]:
        """延迟加载 QMT 真实客户端"""
        if self._qmt_available is None:
            try:
                from app.utils.qmt_client import QMTRealClient, is_qmt_available

                if is_qmt_available():
                    account_id = self.config.get(
                        "account", settings.QMT_ACCOUNT_ID
                    ) or "QMT001"
                    self._qmt_client = QMTRealClient(
                        account_id=account_id,
                        account_type=settings.QMT_ACCOUNT_TYPE,
                    )
                    self._qmt_available = True
                else:
                    self._qmt_available = False
            except Exception as e:
                logger.warning(f"加载 QMT 客户端失败: {e}")
                self._qmt_available = False
        return self._qmt_client if self._qmt_available else None

    # ------------------------------------------------------------------
    # 公共接口
    # ------------------------------------------------------------------
    async def get_account_info(self) -> Optional[Dict[str, Any]]:
        if not self.is_connected:
            await self.connect()

        if self.broker_type == "qmt" and self._qmt_client:
            return await self._qmt_client.get_account_info()
        return self.account

    async def place_order(
        self,
        etf_code: str,
        direction: str,
        price: float,
        shares: int,
        order_type: str = "limit",
    ) -> Dict[str, Any]:
        if not self.is_connected:
            await self.connect()

        if self.broker_type == "qmt" and self._qmt_client:
            return await self._qmt_client.place_order(
                etf_code=etf_code,
                direction=direction,
                price=price,
                shares=shares,
                order_type=order_type,
            )

        # 模拟下单
        order_id = f"SIM_{uuid.uuid4().hex[:8]}"
        logger.info(f"模拟下单: {direction} {etf_code} {shares}股 @ {price}")
        return {
            "order_id": order_id,
            "status": "submitted",
            "message": "订单已提交",
        }

    async def cancel_order(self, order_id: str) -> Dict[str, Any]:
        if not self.is_connected:
            await self.connect()

        if self.broker_type == "qmt" and self._qmt_client:
            return await self._qmt_client.cancel_order(order_id)

        logger.info(f"模拟撤单: {order_id}")
        return {"status": "cancelled", "message": "撤单成功"}

    async def get_order_status(self, order_id: str) -> Dict[str, Any]:
        if self.broker_type == "qmt" and self._qmt_client:
            return await self._qmt_client.get_order_status(order_id)

        statuses = ["pending", "partial", "filled", "cancelled"]
        status = random.choice(statuses)
        return {
            "order_id": order_id,
            "status": status,
            "filled_shares": 100 if status == "filled" else 0,
            "filled_price": 1.0,
            "message": f"订单状态: {status}",
        }

    async def get_positions(self) -> List[Dict[str, Any]]:
        if self.broker_type == "qmt" and self._qmt_client:
            return await self._qmt_client.get_positions()
        return []

    async def get_trades(
        self, start_date: Optional[str] = None, end_date: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        if self.broker_type == "qmt" and self._qmt_client:
            return await self._qmt_client.get_trades(start_date, end_date)
        return []


# 全局券商服务实例
broker_service_instance: Optional[BrokerService] = None


async def get_broker_service(
    broker_type: str = "simulated", config: Optional[Dict] = None
) -> BrokerService:
    """获取券商服务实例（单例模式）"""
    global broker_service_instance
    if broker_service_instance is None:
        broker_service_instance = BrokerService(broker_type, config)
        await broker_service_instance.connect()
    return broker_service_instance
