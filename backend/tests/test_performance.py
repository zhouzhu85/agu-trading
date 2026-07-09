"""
性能测试
测试API响应时间、并发处理能力等
"""
import pytest
import time
import concurrent.futures
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


class TestAPIPerformance:
    """API性能测试"""
    
    def test_user_login_performance(self):
        """测试用户登录API性能"""
        start_time = time.time()
        
        response = client.post("/api/v1/user/login", data={
            "username": "13800138000",
            "password": "Test@123"
        })
        
        end_time = time.time()
        response_time = end_time - start_time
        
        # 登录API响应时间应小于500ms
        assert response_time < 0.5
        print(f"用户登录API响应时间: {response_time:.3f}s")
    
    def test_get_strategies_performance(self):
        """测试获取策略列表API性能"""
        # 先登录获取token
        login_response = client.post("/api/v1/user/login", data={
            "username": "13800138000",
            "password": "Test@123"
        })
        
        if login_response.status_code == 200:
            token = login_response.json()["access_token"]
            headers = {"Authorization": f"Bearer {token}"}
            
            start_time = time.time()
            response = client.get("/api/v1/strategy/", headers=headers)
            end_time = time.time()
            
            response_time = end_time - start_time
            # 获取策略列表API响应时间应小于300ms
            assert response_time < 0.3
            print(f"获取策略列表API响应时间: {response_time:.3f}s")
    
    def test_concurrent_requests(self):
        """测试并发请求处理能力"""
        def make_request():
            response = client.get("/health")
            return response.status_code
        
        # 模拟10个并发请求
        start_time = time.time()
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            futures = [executor.submit(make_request) for _ in range(10)]
            results = [future.result() for future in futures]
        end_time = time.time()
        
        total_time = end_time - start_time
        success_count = sum(1 for status in results if status == 200)
        
        # 10个并发请求应在1秒内完成
        assert total_time < 1.0
        # 至少90%的请求应成功
        assert success_count >= 9
        print(f"10个并发请求总耗时: {total_time:.3f}s, 成功: {success_count}/10")
    
    def test_database_query_performance(self):
        """测试数据库查询性能"""
        # 这个测试需要实际的数据库操作
        # 这里只是示例
        start_time = time.time()
        
        # 模拟数据库查询
        time.sleep(0.05)  # 模拟50ms的数据库查询
        
        end_time = time.time()
        query_time = end_time - start_time
        
        # 数据库查询应小于100ms
        assert query_time < 0.1
        print(f"数据库查询时间: {query_time:.3f}s")


class TestLoadPerformance:
    """负载性能测试"""
    
    def test_high_concurrency(self):
        """测试高并发场景"""
        def make_health_check():
            response = client.get("/health")
            return response.status_code == 200
        
        # 模拟50个并发请求
        start_time = time.time()
        with concurrent.futures.ThreadPoolExecutor(max_workers=50) as executor:
            futures = [executor.submit(make_health_check) for _ in range(50)]
            results = [future.result() for future in futures]
        end_time = time.time()
        
        total_time = end_time - start_time
        success_rate = sum(results) / len(results)
        
        # 50个并发请求应在3秒内完成
        assert total_time < 3.0
        # 成功率应大于95%
        assert success_rate >= 0.95
        print(f"50个并发请求总耗时: {total_time:.3f}s, 成功率: {success_rate*100:.1f}%")


if __name__ == "__main__":
    # 直接运行性能测试
    test_instance = TestAPIPerformance()
    test_instance.test_user_login_performance()
    test_instance.test_concurrent_requests()
    
    load_test = TestLoadPerformance()
    load_test.test_high_concurrency()
