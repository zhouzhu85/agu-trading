# 后端Docker配置
FROM python:3.11-slim

# 设置工作目录
WORKDIR /app

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    && rm -rf /var/lib/apt/lists/*

# 复制依赖文件
COPY requirements.txt .

# 安装Python依赖
RUN pip install --no-cache-dir -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple

# 复制应用代码
COPY . .

# 暴露端口
EXPOSE 8000

# 等待数据库就绪的启动脚本
RUN apt-get update && apt-get install -y netcat-openbsd && rm -rf /var/lib/apt/lists/*

# 启动应用（等待数据库就绪后执行迁移）
# 单 worker：行情缓存为进程内内存缓存，多 worker 会导致缓存无法共享、每次重拉行情(慢)。
# akshare 已通过 asyncio.to_thread 在子线程执行，不阻塞事件循环，单 worker 并发足够。
CMD ["sh", "-c", "echo 'Waiting for database...' && while ! nc -z db 5432; do sleep 1; done; echo 'Database is ready.' && alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 1"]
