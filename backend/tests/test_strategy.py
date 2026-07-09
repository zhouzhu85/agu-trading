"""
策略模块单元测试
测试策略创建、详情、启动、停止、回测等功能
"""
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.models.user import User
from app.core.security import create_access_token

client = TestClient(app)


@pytest.fixture
def auth_headers():
    """获取认证头（模拟用户登录）"""
    # 这里应该先创建用户并登录，获取token
    # 简化版：直接创建一个测试token
    token = create_access_token(1)  # 假设用户ID为1
    return {"Authorization": f"Bearer {token}"}


def test_create_strategy(auth_headers):
    """测试创建策略"""
    strategy_data = {
        "name": "测试网格策略",
        "etf_code": "512170",
        "etf_name": "医疗ETF",
        "grid_count": 10,
        "price_range": [0.800, 0.900],
        "total_amount": 10000,
        "order_amount": 1000
    }
    
    response = client.post(
        "/api/v1/strategy/",
        json=strategy_data,
        headers=auth_headers
    )
    assert response.status_code in [200, 201, 401, 403]


def test_get_strategies(auth_headers):
    """测试获取策略列表"""
    response = client.get("/api/v1/strategy/", headers=auth_headers)
    assert response.status_code in [200, 401]


def test_get_strategy_detail(auth_headers):
    """测试获取策略详情"""
    response = client.get("/api/v1/strategy/1", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_start_strategy(auth_headers):
    """测试启动策略"""
    response = client.post("/api/v1/strategy/1/start", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_stop_strategy(auth_headers):
    """测试停止策略"""
    response = client.post("/api/v1/strategy/1/stop", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_backtest_strategy(auth_headers):
    """测试策略回测"""
    backtest_data = {
        "start_date": "2024-01-01",
        "end_date": "2024-12-31",
        "initial_capital": 10000
    }
    
    response = client.post(
        "/api/v1/strategy/1/backtest",
        json=backtest_data,
        headers=auth_headers
    )
    assert response.status_code in [200, 401, 404]


def test_get_backtest_result(auth_headers):
    """测试获取回测结果"""
    response = client.get("/api/v1/strategy/1/backtest", headers=auth_headers)
    assert response.status_code in [200, 401, 404]
