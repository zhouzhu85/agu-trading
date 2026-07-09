"""
测试配置文件
配置测试数据库、测试客户端等
"""
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.database import Base, engine
from app.models.user import User
from app.models.strategy import Strategy
from app.core.security import get_password_hash

@pytest.fixture(scope="session")
def db_engine():
    """创建测试数据库引擎"""
    # 使用测试数据库
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def db_session(db_engine):
    """创建测试数据库会话"""
    connection = db_engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)
    
    yield session
    
    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def client():
    """创建测试客户端"""
    return TestClient(app)


@pytest.fixture
def test_user(db_session):
    """创建测试用户"""
    user = User(
        phone="13800138000",
        password_hash=get_password_hash("Test@123"),
        name="测试用户",
        is_active=True
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def auth_headers(test_user):
    """获取认证头"""
    from app.core.security import create_access_token
    token = create_access_token(test_user.id)
    return {"Authorization": f"Bearer {token}"}
