"""
数据库迁移配置
使用Alembic进行数据库版本管理
"""
from logging.config import fileConfig
from sqlalchemy import create_engine, pool
from alembic import context
import sys
import os

# 添加项目根目录到Python路径
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

# 导入应用模型
from app.models.user import User
from app.models.strategy import Strategy
from app.models.signal import Signal
from app.models.order import Order
from app.models.position import Position
from app.models.notification import Notification, DeviceToken
from app.dependencies import Base

# Alembic配置
config = context.config

# 优先使用环境变量 DATABASE_URL（Docker 中为 db:5432），否则回退配置文件
DATABASE_URL = os.environ.get("DATABASE_URL", config.get_main_option("sqlalchemy.url"))
# Alembic 需要使用同步驱动，将 asyncpg 替换为 psycopg2
if DATABASE_URL and "+asyncpg" in DATABASE_URL:
    DATABASE_URL = DATABASE_URL.replace("+asyncpg", "")

# 设置日志
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# 设置迁移目标
target_metadata = Base.metadata

def run_migrations_offline():
    """离线迁移"""
    context.configure(
        url=DATABASE_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online():
    """在线迁移"""
    connectable = create_engine(DATABASE_URL, poolclass=pool.NullPool)

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
