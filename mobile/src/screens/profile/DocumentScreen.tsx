import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { colors } from "../../theme/colors";
import ScreenHeader from "../../components/ScreenHeader";

// 静态文档内容（用户协议 / 隐私政策 / 风险揭示书 / 帮助 / 关于）
const DOCUMENTS: { [key: string]: { title: string; content: string } } = {
  agreement: {
    title: "用户协议",
    content:
      "一、总则\n" +
      "1. 本软件（以下简称“ETF 量化交易助手”）是一款为个人投资者提供 ETF 均线偏离度策略配置与自动化交易辅助工具的产品。\n" +
      "2. 您在使用本服务前，应当仔细阅读并充分理解本协议全部内容。\n\n" +
      "二、服务说明\n" +
      "1. 本产品仅提供策略执行工具，不构成任何投资建议或收益承诺。\n" +
      "2. 所有交易决策由用户在策略参数中设定，系统依据设定规则自动执行。\n\n" +
      "三、风险揭示\n" +
      "1. 量化策略无法保证盈利，市场波动可能导致本金损失。\n" +
      "2. 用户应基于自身风险承受能力谨慎使用。\n\n" +
      "四、免责声明\n" +
      "因行情数据延迟、券商接口异常、网络故障等原因导致的交易失败或延迟，本平台不承担责任。",
  },
  privacy: {
    title: "隐私政策",
    content:
      "我们高度重视您的个人信息保护。\n\n" +
      "一、信息收集\n" +
      "1. 为保障交易安全，我们会收集您的手机号、实名认证信息（姓名、身份证号）。\n" +
      "2. 券商账户授权信息仅用于调用交易接口，token 不落地存储。\n\n" +
      "二、信息使用\n" +
      "1. 您的信息仅用于账户认证、策略运行与合规风控。\n" +
      "2. 我们不会向第三方出售您的个人信息。\n\n" +
      "三、信息存储\n" +
      "身份信息加密存储，交易记录按监管要求留存。",
  },
  risk: {
    title: "风险揭示书",
    content:
      "重要提示：投资有风险，入市需谨慎。\n\n" +
      "一、市场风险\n" +
      "ETF 价格受市场供需、宏观经济等因素影响，可能出现大幅波动甚至本金亏损。\n\n" +
      "二、策略风险\n" +
      "低位买入后价格可能继续下跌，均线偏离度策略不能保证抄底成功。\n\n" +
      "三、技术风险\n" +
      "行情中断、交易通道故障、推送延迟等技术问题可能影响策略执行。\n\n" +
      "四、适当性\n" +
      "本产品适合风险承受能力为积极型及以上的投资者，请在完成风险测评后使用。",
  },
  help: {
    title: "使用帮助",
    content:
      "常见问题\n\n" +
      "Q：如何创建第一个策略？\n" +
      "A：首页点击“创建策略”，选择 ETF、设置均线周期与低位阈值等参数，确认后即可运行。\n\n" +
      "Q：什么是低位区信号？\n" +
      "A：当 ETF 价格低于其 N 日均线达到设定百分比（如 -5%）时，触发买入信号。\n\n" +
      "Q：如何绑定券商？\n" +
      "A：进入“我的 - 券商绑定”，选择交易模式并授权券商账户。\n\n" +
      "Q：为什么没有自动交易？\n" +
      "A：请确认已完成实名认证、风险测评与券商绑定，且策略处于“运行中”状态。",
  },
  about: {
    title: "关于我们",
    content:
      "ETF 量化交易助手 v1.0\n\n" +
      "一款聚焦“低位区识别 + 自动买入”的 ETF 量化交易工具。\n\n" +
      "使命：用规则化、自动化的方式帮助散户克服追涨杀跌，实现低位布局。\n\n" +
      "客服邮箱：support@example.com",
  },
};

export default function DocumentScreen({ route, navigation }: any) {
  const { type, title, content } = route.params || {};
  const doc = DOCUMENTS[type] || { title: title || "文档", content: content || "" };

  return (
    <View style={styles.container}>
      <ScreenHeader title={doc.title} onBack={() => navigation.goBack()} />
      <ScrollView style={styles.content}>
        <Text style={styles.body}>{doc.content}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, padding: 20 },
  body: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 24,
  },
});
