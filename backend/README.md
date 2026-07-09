# ETF 量化交易系统 - 后端服务

基于 Python FastAPI 构建的 ETF 量化交易系统后端 API 服务。

## 功能模块

- 用户认证（手机号+验证码、Apple ID、Google 登录）
- 策略配置与管理（均线偏离度策略）
- 行情数据采集（接入 akshare）
- 信号检测引擎
- 交易执行与风控
- 持仓与收益展示
- 回测功能

## 技术栈

- Python 3.11+
- FastAPI
- SQLAlchemy 2.0 (异步)
- PostgreSQL
- Redis
- akshare (行情数据)

## 快速开始

### 1. 安装依赖

```bash
cd backend
pip install -r requirements.txt
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env` 并修改配置：

```bash
cp .env.example .env
```

### 3. 创建数据库

```bash
createdb etf_quant
```

### 4. 运行服务

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 5. 访问 API 文档

- Swagger UI: http://localhost:8000/api/docs
- ReDoc: http://localhost:8000/api/redoc

## API 端点

### 认证
- `POST /api/v1/auth/sms/send` - 发送短信验证码
- `POST /api/v1/auth/sms/verify` - 验证短信验证码
- `POST /api/v1/auth/login` - 手机号登录
- `GET /api/v1/auth/me` - 获取当前用户信息

### 策略
- `POST /api/v1/strategy` - 创建策略
- `GET /api/v1/strategy` - 获取策略列表
- `GET /api/v1/strategy/{id}` - 获取策略详情
- `PUT /api/v1/strategy/{id}` - 更新策略
- `DELETE /api/v1/strategy/{id}` - 删除策略

### 行情
- `GET /api/v1/market/search?keyword=` - 搜索 ETF
- `GET /api/v1/market/realtime/{code}` - 获取实时行情
- `GET /api/v1/market/kline/{code}` - 获取 K 线数据
- `GET /api/v1/market/hot` - 获取热门 ETF

## 开发计划

- [x] 项目初始化
- [x] 后端基础框架
- [x] 数据库模型
- [x] 用户认证 API
- [x] 行情数据 API
- [x] 策略管理 API
- [ ] 策略引擎（信号检测）
- [ ] 交易执行与风控
- [ ] 回测功能
- [ ] 消息推送
