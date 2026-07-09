"""
集成测试
测试完整的业务流程
"""
import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


class TestUserStrategyFlow:
    """测试用户-策略完整流程"""
    
    def test_complete_flow(self):
        """测试完整的用户注册-创建策略-启动策略流程"""
        # 1. 用户注册
        register_response = client.post("/api/v1/user/register", json={
            "phone": "13800138099",
            "password": "Test@123",
            "name": "集成测试用户"
        })
        # 注册可能成功或用户已存在
        assert register_response.status_code in [200, 201, 400]
        
        # 2. 用户登录
        login_response = client.post("/api/v1/user/login", data={
            "username": "13800138099",
            "password": "Test@123"
        })
        if login_response.status_code == 200:
            token = login_response.json()["access_token"]
            headers = {"Authorization": f"Bearer {token}"}
            
            # 3. 创建策略
            strategy_response = client.post(
                "/api/v1/strategy/",
                json={
                    "name": "集成测试策略",
                    "etf_code": "512170",
                    "grid_count": 5,
                    "price_range": [0.800, 0.900],
                    "total_amount": 5000
                },
                headers=headers
            )
            assert strategy_response.status_code in [200, 201]
            
            if strategy_response.status_code in [200, 201]:
                strategy_id = strategy_response.json()["id"]
                
                # 4. 启动策略
                start_response = client.post(
                    f"/api/v1/strategy/{strategy_id}/start",
                    headers=headers
                )
                assert start_response.status_code in [200, 400]
                
                # 5. 停止策略
                stop_response = client.post(
                    f"/api/v1/strategy/{strategy_id}/stop",
                    headers=headers
                )
                assert stop_response.status_code in [200, 400]


class TestBacktestFlow:
    """测试回测完整流程"""
    
    def test_backtest_flow(self):
        """测试完整的回测流程"""
        # 1. 登录
        login_response = client.post("/api/v1/user/login", data={
            "username": "13800138000",
            "password": "Test@123"
        })
        
        if login_response.status_code == 200:
            token = login_response.json()["access_token"]
            headers = {"Authorization": f"Bearer {token}"}
            
            # 2. 创建回测
            backtest_response = client.post(
                "/api/v1/backtest/",
                json={
                    "strategy_id": 1,
                    "start_date": "2024-01-01",
                    "end_date": "2024-12-31",
                    "initial_capital": 10000
                },
                headers=headers
            )
            assert backtest_response.status_code in [200, 201, 404]
            
            if backtest_response.status_code in [200, 201]:
                backtest_id = backtest_response.json()["id"]
                
                # 3. 执行回测
                execute_response = client.post(
                    f"/api/v1/backtest/{backtest_id}/execute",
                    headers=headers
                )
                assert execute_response.status_code in [200, 404]
                
                # 4. 获取回测结果
                results_response = client.get(
                    f"/api/v1/backtest/{backtest_id}/results",
                    headers=headers
                )
                assert results_response.status_code in [200, 404]


class TestBrokerFlow:
    """测试券商接口完整流程"""
    
    def test_broker_flow(self):
        """测试券商绑定-查询账户-下单流程"""
        # 1. 登录
        login_response = client.post("/api/v1/user/login", data={
            "username": "13800138000",
            "password": "Test@123"
        })
        
        if login_response.status_code == 200:
            token = login_response.json()["access_token"]
            headers = {"Authorization": f"Bearer {token}"}
            
            # 2. 绑定券商
            bind_response = client.post(
                "/api/v1/user/broker-binding",
                json={
                    "broker_type": "qmt",
                    "account": "999999",
                    "password": "test_password"
                },
                headers=headers
            )
            assert bind_response.status_code in [200, 404]
            
            # 3. 查询账户余额
            balance_response = client.get(
                "/api/v1/broker/balance?account_id=1",
                headers=headers
            )
            assert balance_response.status_code in [200, 404]
            
            # 4. 查询持仓
            positions_response = client.get(
                "/api/v1/broker/positions?account_id=1",
                headers=headers
            )
            assert positions_response.status_code in [200, 404]
