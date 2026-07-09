# 部署指南

## 生产环境部署步骤

### 1. 服务器准备

#### 最低配置要求
- CPU: 2核
- 内存: 4GB
- 硬盘: 50GB
- 操作系统: Ubuntu 20.04 LTS / CentOS 7+

#### 安装必要软件
```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# 安装Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# 安装Nginx
sudo apt install nginx -y

# 安装SSL证书工具
sudo apt install certbot python3-certbot-nginx -y
```

### 2. 获取代码

```bash
# 克隆代码
git clone <repository-url>
cd a_gu_app/backend

# 切换到生产分支
git checkout main
```

### 3. 配置环境变量

```bash
# 复制环境变量示例文件
cp .env.example .env

# 编辑配置文件
nano .env
```

**重要配置项**:
```ini
# 必须修改的配置
SECRET_KEY=your-super-secret-key-change-this
DATABASE_URL=postgresql://agu_user:strong_password@db:5432/agu_trading
REDIS_URL=redis://redis:6379/0

# 生产环境配置
DEBUG=False
ENVIRONMENT=production

# 券商接口配置（如需实盘交易）
QMT_HOST=your-qmt-host
QMT_PORT=your-qmt-port
QMT_ACCOUNT=your-qmt-account
QMT_PASSWORD=your-qmt-password

# 推送通知配置（如需启用推送）
FCM_SERVER_KEY=your-fcm-server-key
APNS_KEY_ID=your-apns-key-id
APNS_TEAM_ID=your-apns-team-id
APNS_BUNDLE_ID=your-bundle-id
APNS_PRIVATE_KEY_PATH=path-to-apns-key
```

### 4. 配置SSL证书（可选但推荐）

```bash
# 获取SSL证书
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# 自动续期
sudo certbot renew --dry-run
```

### 5. 使用Docker Compose部署

```bash
# 构建Docker镜像
docker-compose build

# 启动服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 运行数据库迁移
docker-compose exec backend alembic upgrade head
```

### 6. 配置Nginx反向代理

编辑Nginx配置文件:
```bash
sudo nano /etc/nginx/sites-available/agu-trading
```

添加以下配置:
```nginx
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # 重定向到HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;
    
    # SSL配置
    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
    
    # API代理
    location /api {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # 健康检查
    location /health {
        proxy_pass http://localhost:8000/health;
    }
}
```

启用配置:
```bash
sudo ln -s /etc/nginx/sites-available/agu-trading /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 7. 移动端应用构建

#### Android构建
```bash
cd mobile
npm install
eas build --platform android --profile production
```

#### iOS构建
```bash
cd mobile
npm install
eas build --platform ios --profile production
```

#### 配置移动端API地址
编辑 `mobile/src/services/api.ts`:
```typescript
const BASE_URL = "https://yourdomain.com/api/v1";
```

### 8. 监控和维护

#### 日志查看
```bash
# 查看Docker容器日志
docker-compose logs -f backend
docker-compose logs -f db
docker-compose logs -f redis

# 查看Nginx日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

#### 数据库备份
```bash
# 创建备份
docker-compose exec db pg_dump -U agu_user agu_trading > backup_$(date +%Y%m%d).sql

# 恢复备份
docker-compose exec -T db psql -U agu_user agu_trading < backup_20240101.sql
```

#### 更新部署
```bash
# 拉取最新代码
git pull origin main

# 重新构建并部署
docker-compose down
docker-compose build --no-cache
docker-compose up -d

# 运行数据库迁移
docker-compose exec backend alembic upgrade head
```

### 9. 性能优化

#### 数据库优化
```sql
-- 创建索引
CREATE INDEX idx_trades_created_at ON trades(created_at);
CREATE INDEX idx_signals_created_at ON signals(created_at);
CREATE INDEX idx_notifications_user_id_read ON notifications(user_id, is_read);

-- 定期清理旧数据
DELETE FROM notifications WHERE created_at < NOW() - INTERVAL '90 days';
DELETE FROM signals WHERE created_at < NOW() - INTERVAL '180 days';
```

#### Redis缓存配置
```bash
# 编辑Redis配置
docker-compose exec redis redis-cli CONFIG SET maxmemory 256mb
docker-compose exec redis redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

#### 后端多进程
编辑 `docker-compose.yml`:
```yaml
backend:
  command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
```

### 10. 安全加固

#### 防火墙配置
```bash
# 只允许必要端口
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS
sudo ufw enable
```

#### 数据库安全
```bash
# 修改数据库密码
docker-compose exec db psql -U agu_user -d agu_trading -c "ALTER USER agu_user PASSWORD 'new_strong_password';"

# 禁止数据库端口对外访问
# 在docker-compose.yml中注释掉ports配置
```

#### API安全
- 启用HTTPS
- 配置CORS白名单
- 启用速率限制
- 使用强密钥

### 11. 故障排查

#### 常见问题

**问题1: 后端服务无法启动**
```bash
# 查看日志
docker-compose logs backend

# 检查环境变量
docker-compose exec backend env

# 检查数据库连接
docker-compose exec backend python -c "from app.database import engine; engine.connect()"
```

**问题2: 数据库迁移失败**
```bash
# 查看迁移历史
docker-compose exec backend alembic history

# 回滚迁移
docker-compose exec backend alembic downgrade -1

# 重新迁移
docker-compose exec backend alembic upgrade head
```

**问题3: 移动端无法连接后端**
```bash
# 检查后端服务状态
curl https://yourdomain.com/health

# 检查CORS配置
# 确保BACKEND_CORS_ORIGINS包含移动端地址
```

### 12. 部署检查清单

- [ ] 服务器配置完成
- [ ] Docker和Docker Compose安装完成
- [ ] 代码克隆完成
- [ ] 环境变量配置完成
- [ ] SSL证书配置完成（可选）
- [ ] Docker镜像构建完成
- [ ] 数据库迁移完成
- [ ] Nginx配置完成
- [ ] 移动端构建完成
- [ ] API地址配置正确
- [ ] 防火墙配置完成
- [ ] 监控和日志配置完成
- [ ] 数据库备份策略配置完成
- [ ] 性能优化完成
- [ ] 安全加固完成
- [ ] 故障排查文档准备完成

---

**部署完成后，请务必测试所有功能，确保系统正常运行。**
