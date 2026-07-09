"""
券商接口模块单元测试
测试券商绑定、账户查询、下单等功能
"""
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.security import create_access_token

client = TestClient(app)


@pytest.fixture
def auth_headers():
    """获取认证头"""
    token = create_access_token(1)
    return {"Authorization": f"Bearer {token}"}


def test_bind_broker(auth_headers):
    """测试绑定券商"""
    response = client.post(
        "/api/v1/user/broker-binding",
        json={
            "broker_type": "qmt",
            "account": "999999",
            "password": "test_password"
        },
        headers=auth_headers
    )
    assert response.status_code in [200, 401]


def test_get_broker_accounts(auth_headers):
    """测试获取券商账户列表"""
    response = client.get("/api/v1/broker/accounts", headers=auth_headers)
    assert response.status_code in [200, 401]


def test_get_account_balance(auth_headers):
    """测试获取账户余额"""
    response = client.get("/api/v1/broker/balance?account_id=1", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_get_account_positions(auth_headers):
    """测试获取账户持仓"""
    response = client.get("/api/v1/broker/positions?account_id=1", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_place_order(auth_headers):
    """测试下单"""
    order_data = {
        "account_id": 1,
        "etf_code": "512170",
        "direction": "buy",
        "order_type": "limit",
        "price": 0.850,
        "quantity": 1000
    }
    
    response = client.post(
        "/api/v1/broker/order",
        json=order_data,
        headers=auth_headers
    )
    assert response.status_code in [200, 401, 404]


def test_get_orders(auth_headers):
    """测试获取订单列表"""
    response = client.get("/api/v1/broker/orders?account_id=1", headers=auth_headers)
    assert response.status_code in [200, 401]
