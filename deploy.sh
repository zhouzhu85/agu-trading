#!/bin/bash
# 部署脚本
# 用于生产环境部署A股ETF网格策略交易系统

set -e  # 遇到错误立即退出

echo "=========================================="
echo "A股ETF网格策略交易系统 - 部署脚本"
echo "=========================================="

# 1. 检查环境变量
echo "\n[1/7] 检查环境变量..."
if [ ! -f .env ]; then
    echo "错误: .env文件不存在，请先创建配置文件"
    echo "提示: 复制.env.example为.env并修改配置"
    exit 1
fi
echo "✓ 环境变量检查通过"

# 2. 检查Docker
echo "\n[2/7] 检查Docker..."
if ! command -v docker &> /dev/null; then
    echo "错误: Docker未安装，请先安装Docker"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "错误: Docker Compose未安装，请先安装Docker Compose"
    exit 1
fi
echo "✓ Docker检查通过"

# 3. 拉取代码（如果使用Git）
echo "\n[3/7] 更新代码..."
if [ -d .git ]; then
    git pull origin main
    echo "✓ 代码更新完成"
else
    echo "⚠ 非Git仓库，跳过代码更新"
fi

# 4. 构建Docker镜像
echo "\n[4/7] 构建Docker镜像..."
docker-compose build --no-cache
echo "✓ Docker镜像构建完成"

# 5. 停止旧容器
echo "\n[5/7] 停止旧容器..."
docker-compose down || true
echo "✓ 旧容器已停止"

# 6. 启动新容器
echo "\n[6/7] 启动新容器..."
docker-compose up -d
echo "✓ 新容器已启动"

# 7. 运行数据库迁移
echo "\n[7/7] 运行数据库迁移..."
sleep 5  # 等待数据库启动
docker-compose exec -T backend alembic upgrade head
echo "✓ 数据库迁移完成"

# 8. 健康检查
echo "\n检查服务健康状态..."
sleep 5
if curl -f http://localhost:8000/health &> /dev/null; then
    echo "✓ 后端服务健康检查通过"
else
    echo "⚠ 后端服务健康检查失败，请检查日志"
fi

echo "\n=========================================="
echo "部署完成！"
echo "=========================================="
echo "服务访问地址:"
echo "  - 后端API: http://localhost:8000"
echo "  - API文档: http://localhost:8000/docs"
echo "  - 数据库: localhost:5432"
echo "  - Redis: localhost:6379"
echo ""
echo "查看日志: docker-compose logs -f"
echo "停止服务: docker-compose down"
echo "=========================================="
