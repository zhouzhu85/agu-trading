---
name: ETF量化交易系统全栈开发计划
overview: 基于React Native + Python FastAPI全栈开发ETF量化交易系统，包含移动端App（iOS/Android）和云端服务（行情API、策略引擎、交易接口），接入第三方行情数据源。
design:
  architecture:
    framework: react
  styleKeywords:
    - Financial
    - Professional
    - Clean
    - Information-dense
    - Blue-theme
  fontSystem:
    fontFamily: PingFang SC
    heading:
      size: 17px
      weight: 600
    subheading:
      size: 15px
      weight: 500
    body:
      size: 14px
      weight: 400
  colorSystem:
    primary:
      - "#1890FF"
      - "#096DD9"
    background:
      - "#F5F5F5"
      - "#FFFFFF"
    text:
      - "#262626"
      - "#595959"
      - "#8C8C8C"
    functional:
      - "#F5222D"
      - "#52C418"
      - "#FAAD14"
todos:
  - id: setup-project
    content: 初始化项目结构：创建 backend 和 mobile 目录，配置 package.json / requirements.txt 等基础文件
    status: completed
  - id: backend-foundation
    content: 搭建后端基础框架：FastAPI 应用入口、数据库连接、CORS 配置、环境变量管理
    status: completed
    dependencies:
      - setup-project
  - id: backend-models
    content: 设计并实现数据库模型：User、Strategy、Signal、Order、Position 表的 SQLAlchemy 定义与 Alembic 迁移
    status: completed
    dependencies:
      - backend-foundation
  - id: backend-auth-api
    content: 实现用户认证 API：手机号登录/注册、Token 签发与验证、Apple ID 登录接口
    status: completed
    dependencies:
      - backend-models
  - id: backend-market-service
    content: 实现行情数据采集服务：接入东方财富/Sina API、实现 ETF 搜索、实时行情、K线数据接口
    status: completed
    dependencies:
      - backend-foundation
  - id: backend-strategy-engine
    content: 实现策略引擎：信号检测逻辑、偏离度计算、信号去重、异步任务队列
    status: completed
    dependencies:
      - backend-market-service
  - id: backend-trade-risk
    content: 实现交易执行与风控模块：下单接口、风控规则校验、订单状态管理
    status: completed
    dependencies:
      - backend-strategy-engine
  - id: backend-backtest-notification
    content: 实现回测功能与消息推送：历史数据回测、APNs/FCM 推送集成
    status: completed
    dependencies:
      - backend-trade-risk
  - id: mobile-setup
    content: 初始化 React Native 项目：TypeScript 配置、导航结构、主题系统、API 服务层
    status: completed
    dependencies:
      - setup-project
  - id: mobile-auth-flow
    content: 实现用户认证流程：登录页、实名认证、风险测评、券商绑定页面
    status: completed
    dependencies:
      - mobile-setup
  - id: mobile-home-strategy
    content: 实现首页与策略模块：首页布局、策略列表、创建/编辑策略、策略详情页
    status: completed
    dependencies:
      - mobile-auth-flow
  - id: mobile-trade-position
    content: 实现交易与持仓模块：交易记录列表、交易详情、持仓展示、收益曲线
    status: completed
    dependencies:
      - mobile-home-strategy
  - id: mobile-profile-notification
    content: 实现个人中心与消息通知：个人资料、设置页面、消息中心、推送通知处理
    status: completed
    dependencies:
      - mobile-trade-position
  - id: integration-test
    content: 前后端联调与测试：API 接口测试、关键业务流程验证、性能优化
    status: completed
    dependencies:
      - mobile-profile-notification
---

## 产品概述

ETF 量化交易系统是一款面向个人投资者的跨平台移动应用（iOS + Android），核心功能是通过"均线偏离度"策略自动识别 ETF 低位区并执行买入操作，实现智能低位布局。系统采用 React Native 开发移动端，Python FastAPI 构建云端服务。

## 核心功能

### F1 - 用户体系

- 手机号 + 验证码注册/登录
- Apple ID 登录（iOS）/ Google 登录（Android）
- 生物识别登录（Face ID / 指纹）
- 实名认证（姓名 + 身份证号）
- 风险测评问卷（10 题）
- 券商账户绑定（通过 QMT 量化终端授权）

### F2 - 策略配置与管理

- 创建策略：选择 ETF、配置均线周期（MA5/10/20/60/120/250）、低位阈值（-1%~-30%）、深度低位阈值、单次买入金额、深度低位加倍、每日最大买入次数、策略总资金上限
- 策略状态管理：运行中 / 暂停 / 停止 / 已过期
- 策略编辑与删除
- 策略列表展示（按状态筛选、按创建时间/偏离度排序）

### F3 - 行情数据模块

- 接入第三方行情数据 API（东方财富、新浪财经）
- 盘中分钟级更新，盘后日 K 数据计算
- ETF 搜索与推荐列表
- 均线数据计算与缓存

### F4 - 信号检测引擎

- 定时任务检测（每分钟/收盘后）
- 均线偏离度计算： (当前价 - N日均线) / N日均线 × 100%
- 信号类型：进入低位区、深度低位、离开低位区
- 信号去重（同策略同信号 30 分钟内不重复触发）
- 信号通过风控校验后推送至交易执行模块

### F5 - 交易执行模块

- 交易前风控预检（单笔上限、日内累计、策略总额、账户余额、交易时段、涨跌停限制）
- 生成委托单（市价单 / 限价单）
- 调用券商交易接口（QMT）下单
- 交易状态跟踪：信号生成 → 风控通过 → 委托提交 → 成交/失败
- 交易结果通知用户

### F6 - 风控模块

- 单笔金额上限、日内累计上限、策略总资金上限
- 账户余额不足拦截
- 非交易时段延迟处理
- 涨跌停限制跳过
- 系统级熔断（全市场异常波动暂停所有策略）
- 单用户日限额、策略数量限制

### F7 - 持仓与收益展示

- 持仓列表（按策略分组）
- 持仓明细：ETF 代码、名称、持有份额、成本价、当前价、盈亏比例
- 交易流水记录
- 策略收益曲线 vs 基准收益曲线

### F8 - 消息通知

- 信号触发 + 交易成功推送（APNs / FCM）
- 交易失败、风控拦截通知
- 策略状态变更通知
- 每日摘要（可选）
- 应用内消息中心（历史归档）

### F9 - 回测功能

- 历史回测（最近 1/2/3 年）
- 回测结果展示：触发次数、平均收益、最大回撤、胜率
- 回测免责声明

## 页面结构（共 5 个主 Tab）

1. **首页**：账户总资产、今日盈亏、运行中策略数/今日信号数/今日交易数、最近信号记录
2. **策略**：策略列表、创建/编辑策略、回测入口
3. **交易**：交易流水、委托记录
4. **持仓**：策略持仓、收益统计
5. **我的**：账户信息、券商绑定、风控设置、消息设置、帮助文档

## 技术栈选型

### 移动端（iOS + Android）

- **框架**：React Native 0.74+ with TypeScript
- **状态管理**：Zustand（轻量级，TypeScript 友好）
- **UI 组件库**：React Native Paper（Material Design 基础）+ 自定义金融主题组件
- **网络请求**：Axios + React Query（数据缓存与同步）
- **导航**：React Navigation 6（底部 Tab + 栈导航）
- **图表**：react-native-chart-kit / victory-native（收益曲线）
- **推送通知**：@react-native-firebase/messaging（FCM）+ react-native-apns（APNs）
- **生物识别**：react-native-biometrics
- **存储**：MMKV（高性能键值存储，用于本地缓存）
- **表单**：React Hook Form + Zod（表单校验）

### 云端服务

- **框架**：Python 3.11+ + FastAPI
- **数据库**：PostgreSQL 15（主数据）+ Redis 7（缓存/会话/行情数据）
- **ORM**：SQLAlchemy 2.0 + Alembic（数据库迁移）
- **行情数据采集**：Akshare / Tushare（免费 A 股数据 SDK）+ 东方财富 API
- **策略引擎**：APScheduler（定时任务）+ Redis Queue（异步任务队列）
- **券商接口**：QMT Python SDK（量化交易终端）
- **推送服务**：Firebase Cloud Messaging（Android）+ APNs（iOS）
- **容器化**：Docker + Docker Compose（本地开发）

## 技术架构

### 系统架构图

```mermaid
graph TB
    subgraph "移动端 App"
        A1[iOS App - React Native]
        A2[Android App - React Native]
    end
    
    subgraph "API 网关层"
        B1[FastAPI - API Gateway]
    end
    
    subgraph "业务服务层"
        B2[用户服务]
        B3[策略服务]
        B4[行情服务]
        B5[交易服务]
        B6[风控服务]
        B7[推送服务]
    end
    
    subgraph "数据层"
        C1[(PostgreSQL)]
        C2[(Redis)]
    end
    
    subgraph "外部服务"
        D1[行情数据 API]
        D2[QMT 券商接口]
        D3[APNs]
        D4[FCM]
    end
    
    A1 --> B1
    A2 --> B1
    B1 --> B2
    B1 --> B3
    B1 --> B4
    B1 --> B5
    B3 --> B6
    B5 --> B6
    B2 --> C1
    B3 --> C1
    B5 --> C1
    B4 --> C2
    B4 --> D1
    B5 --> D2
    B7 --> D3
    B7 --> D4
```

### 数据流向

1. **行情数据流**：第三方 API → 行情服务 → Redis 缓存 → 信号检测引擎
2. **策略执行流**：信号生成 → 风控预检 → 交易服务 → QMT 下单 → 结果通知
3. **用户操作流**：App → API 网关 → 对应服务 → 数据库 → 返回结果

## 实现方案

### 后端项目结构

```
etf-quant-backend/
├── app/
│   ├── main.py                 # FastAPI 应用入口
│   ├── config.py               # 配置管理
│   ├── dependencies.py         # 依赖注入
│   ├── api/v1/                 # API 路由
│   │   ├── auth.py
│   │   ├── user.py
│   │   ├── strategy.py
│   │   ├── market.py
│   │   ├── trade.py
│   │   └── backtest.py
│   ├── models/                 # SQLAlchemy 模型
│   │   ├── user.py
│   │   ├── strategy.py
│   │   ├── signal.py
│   │   ├── order.py
│   │   └── position.py
│   ├── schemas/                # Pydantic 验证
│   ├── services/               # 业务逻辑
│   │   ├── auth_service.py
│   │   ├── strategy_engine.py
│   │   ├── market_service.py
│   │   ├── trade_service.py
│   │   ├── risk_service.py
│   │   └── notification_service.py
│   └── utils/                  # 工具函数
│       ├── qmt_wrapper.py
│       └── indicators.py
├── tests/
├── alembic/
└── requirements.txt
```

### 移动端项目结构

```
mobile/
├── src/
│   ├── App.tsx
│   ├── navigation/             # 导航配置
│   ├── screens/                # 页面
│   │   ├── auth/
│   │   ├── home/
│   │   ├── strategy/
│   │   ├── trade/
│   │   ├── position/
│   │   └── profile/
│   ├── components/             # 组件
│   ├── store/                  # Zustand 状态管理
│   ├── services/               # API 服务
│   ├── theme/                  # 主题配置
│   └── types/                  # TypeScript 类型
├── ios/
├── android/
└── package.json
```

## 数据库设计（核心表）

### 用户表（users）

- id: UUID 主键
- phone: 手机号（唯一）
- real_name: 真实姓名
- id_card: 身份证号
- risk_level: 风险等级
- created_at: 创建时间

### 策略表（strategies）

- id: UUID 主键
- user_id: 用户ID（外键）
- etf_code: ETF代码
- ma_period: 均线周期
- low_threshold: 低位阈值
- deep_threshold: 深度低位阈值
- buy_amount: 单次买入金额
- deep_multiplier: 深度低位加倍倍数
- daily_max: 每日最大买入次数
- total_limit: 策略总资金上限
- status: 状态（运行中/暂停/停止）
- created_at: 创建时间

### 信号表（signals）

- id: UUID 主键
- strategy_id: 策略ID（外键）
- signal_type: 信号类型
- deviation: 偏离度
- price: 触发价格
- created_at: 创建时间
- processed: 是否已处理

### 订单表（orders）

- id: UUID 主键
- strategy_id: 策略ID（外键）
- signal_id: 信号ID（外键）
- etf_code: ETF代码
- direction: 买卖方向
- price: 成交价格
- amount: 成交金额
- status: 订单状态
- broker_order_id: 券商订单号
- created_at: 创建时间

### 持仓表（positions）

- id: UUID 主键
- user_id: 用户ID（外键）
- strategy_id: 策略ID（外键）
- etf_code: ETF代码
- shares: 持有份额
- avg_cost: 平均成本
- created_at: 创建时间

## 关键实现细节

### 信号检测引擎（strategy_engine.py）

- 使用 APScheduler 每分钟执行检测任务
- 从 Redis 获取最新行情数据（减少数据库查询）
- 批量计算所有运行中策略的偏离度
- 信号去重：使用 Redis 记录最近触发时间（key: signal:{strategy_id}:{type}, TTL: 30分钟）
- 异步推送至交易队列（Redis Queue）

### 风控服务（risk_service.py）

- 交易前同步检查所有风控规则
- 使用数据库事务确保持仓更新一致性
- 日内计数器使用 Redis 自增（每日盘后重置）

### React Native 性能优化

- 使用 MMKV 缓存行情数据（避免频繁网络请求）
- 列表使用 FlatList + getItemLayout（提升渲染性能）
- 收益曲线图使用原生驱动动画
- 数字变化使用 react-native-animated-numbers（滚动动画）

## 设计风格

采用金融类 App 专业的视觉设计风格，主色调为金融蓝（#1890FF），配合涨红（#F5222D）和跌绿（#52C418）的标准金融色彩规范。整体风格简洁专业，信息层级清晰。

## 设计系统

### 色彩规范

- 主色：金融蓝 #1890FF（按钮、选中状态、链接）
- 涨色：红 #F5222D（上涨、买入、盈利）
- 跌色：绿 #52C418（下跌、卖出、亏损）
- 警告色：#FAAD14（深度低位提示）
- 背景色：#F5F5F5（页面背景）、#FFFFFF（卡片背景）
- 文字色：#262626（主标题）、#595959（副标题）、#8C8C8C（辅助文字）、#BFBFBF（禁用文字）

### 间距规范

- 基础单位：8px
- 页面边距：16px
- 卡片圆角：8px
- 按钮圆角：4px

### 字体规范

- 数字使用等宽字体（Menlo / Consolas）
- 金额字号：32px（总资产）、22px（统计数字）、16px（列表金额）
- 标题字号：17px（导航栏）、15px（卡片标题）、13px（辅助文字）

### 页面设计详情

#### 1. 首页（HomeScreen）

- **顶部资产区域**：蓝色渐变背景（#1890FF → #096DD9），白色文字显示总资产、今日盈亏
- **统计卡片区**：3 个白色卡片横向排列，显示运行中策略数、今日信号数、今日交易数
- **最近信号列表**：白色卡片包裹，每项显示 ETF 名称、信号类型标签（低位区-蓝色、深度低位-橙色）、偏离度、成交状态

#### 2. 策略列表页（StrategyListScreen）

- **顶部筛选栏**：全部/运行中/暂停中/已停止，选中项蓝色下划线
- **策略卡片**：白色圆角卡片，显示策略名称、状态徽标（绿色运行/黄色暂停/灰色停止）、均线周期、低位阈值、当前偏离度、今日交易次数、累计投入

#### 3. 创建策略页（CreateStrategyScreen）

- **ETF 选择器**：搜索框 + 推荐 ETF 芯片（选中状态蓝色高亮）
- **均线周期**：MA5/10/20/60/120/250 按钮组，选中填充蓝色
- **阈值滑块**：自定义滑块组件，显示当前值、范围标签、实时预览
- **金额输入**：数字输入框 + 快捷金额按钮（500/1000/2000/5000）
- **深度低位加倍**：开关组件 + 倍数输入
- **确认创建**：底部固定按钮，点击弹出确认弹窗

#### 4. 策略详情页（StrategyDetailScreen）

- **顶部 header**：蓝色渐变背景，显示策略名称、ETF 代码、状态徽标
- **偏离度指示器**：可视化进度条，标注低位阈值位置、当前偏离度位置
- **统计卡片**：今日信号/今日交易/累计投入
- **参数列表**：键值对展示所有策略参数
- **交易记录列表**：按时间分组显示
- **收益曲线**：SVG 折线图，策略收益（蓝色）vs 基准收益（灰色虚线）

#### 5. 交易记录页（TradeListScreen）

- **时间筛选**：全部/今日/本周/本月
- **日期分组**：每个日期一组，组内显示交易卡片
- **交易卡片**：显示买卖方向（红色买入）、价格、金额、信号类型、成交状态标签

#### 6. 交易详情页（TradeDetailScreen）

- **成交信息区**：价格、数量、金额、手续费、时间、状态
- **信号信息区**：信号类型、触发偏离度、触发时间、委托价格
- **执行流程时间线**：信号生成 → 风控通过 → 委托提交 → 成交（带时间戳）

#### 7. 持仓页（PositionScreen）

- **持仓汇总**：蓝色渐变背景，总市值、总盈亏、收益率
- **按策略分组**：每个策略一个卡片，显示策略名称、状态、持仓市值、盈亏
- **ETF 明细**：份额、成本价、现价、涨跌幅

#### 8. 我的页（ProfileScreen）

- **用户信息卡**：头像 + 姓名 + 风险等级
- **菜单分组**：账户设置（券商绑定、风险测评、实名认证）、交易设置（风控设置、通知设置）、其他（帮助、协议、关于）

#### 9. 登录/注册流程

- **登录页**：手机号 + 验证码输入框，Apple ID 登录按钮，协议勾选
- **实名认证页**：姓名 + 身份证号输入，加密提示
- **风险测评页**：进度条 + 题目 + 单选选项
- **券商绑定页**：券商列表选择 + 资金账号/密码输入

### 交互设计

- 页面切换：右侧滑入动画（300ms）
- 弹窗：底部滑入（200ms）
- 按钮反馈：按下缩放至 0.95（100ms）
- 数字变化：滚动动画（500ms）
- 下拉刷新：使用 React Native 原生下拉刷新
- 长按处理：Android 使用 Bottom Sheet，iOS 使用 Action Sheet

### 平台适配

- **iOS**：使用系统原生导航栏、UITabBar 风格底部栏、Action Sheet
- **Android**：使用 Material Design 组件、BottomNavigationView、Bottom Sheet
- 两端功能完全一致，视觉风格遵循各自平台规范

## Agent Extensions

### SubAgent

- **code-explorer**
- Purpose: 探索现有项目结构，确认是否有可复用的代码或配置文件
- Expected outcome: 确认项目为全新初始化状态，无现有代码需要修改