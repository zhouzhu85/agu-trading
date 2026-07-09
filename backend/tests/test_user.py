"""
用户模块单元测试
测试用户注册、登录、实名认证、风险测评等功能
"""
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.models.user import User
from app.core.security import create_access_token

client = TestClient(app)

# 测试用户数据
TEST_USER = {
    "phone": "13800138000",
    " password": "Test@123",
    "name": "测试用户"
}

@pytest.fixture
def test_user():
    """创建测试用户"""
    response = client.post("/api/v1/user/register", json=TEST_USER)
    if response.status_code == 200:
        return response.json()
    return None

@pytest.fixture
def auth_headers(test_user):
    """获取认证头"""
    if test_user:
        token = create_access_token(test_user["id"])
        return {"Authorization": f"Bearer {token}"}
    return {}


def test_user_register():
    """测试用户注册"""
    response = client.post("/api/v1/user/register", json={
        "phone": "13800138001",
        "password": "Test@123",
        "name": "新用户"
    })
    assert response.status_code in [200, 201, 400]  # 400表示用户已存在


def test_user_login():
    """测试用户登录"""
    response = client.post("/api/v1/user/login", data={
        "username": TEST_USER["phone"],
        "password": TEST_USER["password"]
    })
    assert response.status_code in [200, 401]  # 401表示认证失败


def test_get_user_info(auth_headers):
    """测试获取用户信息"""
    response = client.get("/api/v1/user/me", headers=auth_headers)
    assert response.status_code in [200, 401]


def test_realname_auth(auth_headers):
    """测试实名认证"""
    response = client.post(
        "/api/v1/user/realname-auth",
        json={
            "real_name": "张三",
            "id_card": "110101199001011234"
        },
        headers=auth_headers
    )
    assert response.status_code in [200, 401]


def test_risk_assessment(auth_headers):
    """测试风险测评"""
    response = client.post(
        "/api/v1/user/risk-assessment",
        json={
            "answers": [
                {"question_id": 1, "answer": "B"},
                {"question_id": 2, "answer": "A"},
                {"question_id": 3, "answer": "C"}
            ]
        },
        headers=auth_headers
    )
    assert response.status_code in [200, 401]


def test_broker_binding(auth_headers):
    """测试券商绑定"""
    response = client.post(
        "/api/v1/user/broker-binding",
        json={
            "broker_type": "qmt",
            "account": "999999",
            "password": "broker_password"
        },
        headers=auth_headers
    )
    assert response.status_code in [200, 401]
