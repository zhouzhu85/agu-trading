// 金融主题色彩配置
export const colors = {
  // 主色
  primary: "#1890FF",
  primaryDark: "#096DD9",

  // 涨跌色
  rise: "#F5222D", // 涨/买入/盈利
  fall: "#52C418", // 跌/卖出/亏损
  warning: "#FAAD14", // 警告/深度低位

  // 背景色
  background: "#F5F5F5",
  card: "#FFFFFF",
  cardAlt: "#FAFAFA",

  // 文字色
  textPrimary: "#262626",
  textSecondary: "#595959",
  textHint: "#8C8C8C",
  textDisabled: "#BFBFBF",

  // 功能色
  success: "#52C418",
  error: "#F5222D",
  border: "#E8E8E8",
  divider: "#F0F0F0",

  // 渐变
  gradientStart: "#1890FF",
  gradientEnd: "#096DD9",
} as const;

export type ColorKey = keyof typeof colors;
