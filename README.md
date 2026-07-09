# A股ETF网格策略交易系统

## 项目简介
A股ETF网格策略交易系统是一个全栈移动端应用，帮助用户自动化执行ETF网格交易策略。系统支持策略创建、回测、实盘交易、行情监控等功能。

## 功能特性

### 1. 用户体系
- 手机号注册登录
- JWT身份认证
- 生物识别登录（Face ID/指纹）
- 实名认证
- 风险测评
- 券商账户绑定

### 2. 策略管理
- 网格策略创建与配置
- 策略启动/停止控制
- 实时信号监控
- 交易记录查询
- 策略性能分析

### 3. 回测系统
- 历史数据回测
- 策略性能分析
- 收益率、夏普比率、最大回撤等指标计算
- 回测结果可视化

### 4. 券商接口
- QMT券商接口集成
- 模拟交易/实盘交易切换
- 账户信息查询
- 自动下单执行

### 5. 消息推送
- 交易通知
- 信号提醒
- 系统通知
- 多设备同步

### 6. 行情模块
- 实时行情查看
- K线图展示
- 技术指标计算（MA、MACD、RSI等）
- ETF搜索与筛选

## 技术架构

### 后端
- **框架**: FastAPI
- **ORM**: SQLAlchemy (异步)
- **数据库**: PostgreSQL
- **缓存**: Redis
- **认证**: JWT + bcrypt
- **数据来源**: akshare
- **券商接口**: QMT API

### 移动端
- **框架**: React Native + Expo
- **导航**: React Navigation
- **状态管理**: Zustand
- **UI组件**: React Native Paper
- **图表**: react-native-chart-kit

### 部署
- **容器化**: Docker + Docker Compose
- **反向代理**: Nginx
- **数据库**: PostgreSQL
- **缓存**: Redis

## 快速开始

### 后端部署

1. **克隆代码**
```bash
git clone <repository-url>
cd a_gu_app/backend
```

2. **配置环境变量**
```bash
cp .env.example .env
# 编辑.env文件，修改数据库配置等
```

3. **使用Docker部署**
```bash
# 构建并启动服务
docker-compose up -d

# 运行数据库迁移
docker-compose exec backend alembic upgrade head

# 查看日志
docker-compose logs -f
```

4. **手动部署**
```bash
# 安装依赖
pip install -r requirements.txt

# 运行数据库迁移
alembic upgrade head

# 启动服务
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 移动端部署

1. **安装依赖**
```bash
cd ../mobile
npm install
```

2. **配置API地址**
- 推荐方式：在 `mobile/app.json` 的 `expo.extra.apiUrl` 中设置后端地址；
- 或构建/启动时传入环境变量：`EXPO_PUBLIC_API_URL=http://your-backend:8000/api/v1 npm start`；
- 默认地址为 `http://172.17.8.5:8000/api/v1`，仅作开发参考。

3. **启动开发服务器**
```bash
npm start
```

4. **测试推送通知（必须使用 development build）**
> 从 Expo SDK 53 开始，Android 版 Expo Go 已移除远程推送功能。iOS 版 Expo Go 仍可获取 Expo Push Token，但生产环境建议使用 development build。

- 在 `mobile/app.json` 中确认 `extra.eas.projectId` 为你的 EAS 项目 ID；
- 构建 Android/iOS development build：
```bash
# 安装 EAS CLI
npm install -g eas-cli

# 登录并配置项目
eas login
eas build:configure

# 构建 development build（推荐用于日常开发）
eas build --profile development --platform android
# 或 iOS
eas build --profile development --platform ios
```
- 使用生成的 `.apk` / `.ipa` 安装到真机，并通过 `npm start` 连接 Metro 开发服务器。

5. **构建生产版本**
```bash
# 使用EAS Build构建
eas build --platform android
eas build --platform ios
```


## 测试

### 运行单元测试
```bash
cd backend
python -m pytest tests/test_user.py tests/test_strategy.py -v
```

### 运行集成测试
```bash
cd backend
python -m pytest tests/test_integration.py -v
```

### 运行性能测试
```bash
cd backend
python -m pytest tests/test_performance.py -v -s
```

### 运行所有测试
```bash
cd backend
python run_tests.py
```

## API文档

启动后端服务后，访问以下地址查看API文档：
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## 数据库设计

### 核心表结构

1. **users** - 用户表
2. **strategies** - 策略表
3. **trades** - 交易记录表
4. **signals** - 信号记录表
5. **notifications** - 通知表
6. **device_tokens** - 设备Token表

详细结构请查看数据库迁移脚本。

## 目录结构

```
a_gu_app/
├── backend/                # 后端代码
│   ├── app/              # 应用代码
│   │   ├── api/         # API路由
│   │   ├── models/      # 数据模型
│   │   ├── services/    # 业务逻辑
│   │   └── core/        # 核心配置
│   ├── tests/           # 测试文件
│   ├── alembic/         # 数据库迁移
│   └── requirements.txt # Python依赖
├── mobile/               # 移动端代码
│   ├── src/             # 源代码
│   │   ├── screens/     # 页面组件
│   │   ├── navigation/  # 导航配置
│   │   ├── services/    # API服务
│   │   └── store/      # 状态管理
│   └── package.json     # Node依赖
├── docs/                 # 文档
└── README.md            # 项目说明
```

## 贡献指南

1. Fork本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 提交Pull Request

## 许可证

本项目采用MIT许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 联系方式

如有问题或建议，请提交Issue或联系开发团队。

---

**免责声明**: 本系统仅供学习和研究使用，不构成任何投资建议。使用本系统进行实盘交易可能产生亏损，请谨慎使用。
