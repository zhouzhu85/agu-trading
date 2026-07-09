// 用户类型
export interface User {
  id: string;
  phone: string;
  real_name?: string;
  risk_level: string;
  is_active: boolean;
  created_at: string;
}

// 策略类型
export interface Strategy {
  id: string;
  user_id: string;
  etf_code: string;
  etf_name: string;
  ma_period: number;
  low_threshold: number;
  deep_threshold: number;
  buy_amount: number;
  deep_multiplier: number;
  daily_max: number;
  total_limit: number;
  status: "running" | "paused" | "stopped";
  total_invested: number;
  today_trade_count: number;
  created_at: string;
  updated_at: string;
}

// ETF 行情类型
export interface ETFRealtime {
  code: string;
  name: string;
  current_price: number;
  change: number;
  change_percent: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  amount: number;
  update_time: string;
}

// K线数据类型
export interface KLineData {
  date: string;
  open: number;
  close: number;
  high: number;
  low: number;
  volume: number;
  amount: number;
  ma5?: number;
  ma10?: number;
  ma20?: number;
  ma60?: number;
  ma120?: number;
  ma250?: number;
}

// 信号类型
export interface Signal {
  id: string;
  strategy_id: string;
  signal_type: string;
  deviation: number;
  current_price: number;
  ma_value: number;
  processed: boolean;
  created_at: string;
}

// 订单类型
export interface Order {
  id: string;
  etf_code: string;
  etf_name: string;
  direction: string;
  trigger_price: number;
  filled_price?: number;
  amount: number;
  shares?: number;
  status: string;
  created_at: string;
}

// 持仓类型
export interface Position {
  id: string;
  etf_code: string;
  etf_name: string;
  shares: number;
  avg_cost: number;
  total_invested: number;
  current_price?: number;
  market_value?: number;
  profit_loss?: number;
  profit_loss_percent?: number;
}
