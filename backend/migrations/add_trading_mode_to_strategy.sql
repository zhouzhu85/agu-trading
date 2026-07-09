-- 迁移脚本：为策略表添加交易模式字段
-- 执行日期：2026-07-02

-- 添加交易模式字段
ALTER TABLE strategies ADD COLUMN IF NOT EXISTS trading_mode VARCHAR(20) DEFAULT 'simulated';
ALTER TABLE strategies ADD COLUMN IF NOT EXISTS broker_account VARCHAR(50);
ALTER TABLE strategies ADD COLUMN IF NOT EXISTS broker_type VARCHAR(20);

-- 添加注释
COMMENT ON COLUMN strategies.trading_mode IS '交易模式：simulated（模拟）/ real（实盘）';
COMMENT ON COLUMN strategies.broker_account IS '券商账户';
COMMENT ON COLUMN strategies.broker_type IS '券商类型：qmt / simulated';

-- 创建索引（可选）
CREATE INDEX IF NOT EXISTS idx_strategies_trading_mode ON strategies(trading_mode);
