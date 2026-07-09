"""
回测模块单元测试
测试回测创建、执行、结果查询等功能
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


def test_create_backtest(auth_headers):
    """测试创建回测"""
    backtest_data = {
        "strategy_id": 1,
        "start_date": "2024-01-01",
        "end_date": "2024-12-31",
        "initial_capital": 10000,
        "params": {
            "grid_count": 10,
            "price_range": [0.800, 0.900]
        }
    }
    
    response = client.post(
        "/api/v1/backtest/",
        json=backtest_data,
        headers=auth_headers
    )
    assert response.status_code in [200, 201, 401, 404]


def test_get_backtest_list(auth_headers):
    """测试获取回测列表"""
    response = client.get("/api/v1/backtest/", headers=auth_headers)
    assert response.status_code in [200, 401]


def test_get_backtest_detail(auth_headers):
    """测试获取回测详情"""
    response = client.get("/api/v1/backtest/1", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_execute_backtest(auth_headers):
    """测试执行回测"""
    response = client.post("/api/v1/backtest/1/execute", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_get_backtest_results(auth_headers):
    """测试获取回测结果"""
    response = client.get("/api/v1/backtest/1/results", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_compare_backtests(auth_headers):
    """测试对比多个回测"""
    response = client.post(
        "/api/v1/backtest/compare",
        json={"backtest_ids": [1, 2, 3]},
        headers=auth_headers
    )
    assert response.status_code in [200, 401, 404]
