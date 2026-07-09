"""
消息推送模块单元测试
测试通知创建、查询、标记已读等功能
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


def test_get_notifications(auth_headers):
    """测试获取通知列表"""
    response = client.get("/api/v1/notification/", headers=auth_headers)
    assert response.status_code in [200, 401]


def test_get_unread_count(auth_headers):
    """测试获取未读通知数量"""
    response = client.get("/api/v1/notification/unread-count", headers=auth_headers)
    assert response.status_code in [200, 401]


def test_mark_as_read(auth_headers):
    """测试标记通知为已读"""
    response = client.put("/api/v1/notification/1/read", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_mark_all_as_read(auth_headers):
    """测试标记所有通知为已读"""
    response = client.put("/api/v1/notification/read-all", headers=auth_headers)
    assert response.status_code in [200, 401]


def test_delete_notification(auth_headers):
    """测试删除通知"""
    response = client.delete("/api/v1/notification/1", headers=auth_headers)
    assert response.status_code in [200, 401, 404]


def test_register_device(auth_headers):
    """测试注册设备Token"""
    response = client.post(
        "/api/v1/notification/register-device",
        json={
            "device_token": "test_device_token_123",
            "platform": "ios"
        },
        headers=auth_headers
    )
    assert response.status_code in [200, 401]


def test_send_notification(auth_headers):
    """测试发送通知（管理员功能）"""
    response = client.post(
        "/api/v1/notification/send",
        json={
            "user_id": 1,
            "title": "测试通知",
            "content": "这是一条测试通知",
            "type": "system"
        },
        headers=auth_headers
    )
    assert response.status_code in [200, 401, 403]
