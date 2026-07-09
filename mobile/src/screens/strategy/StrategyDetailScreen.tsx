import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import { StackNavigationProp } from "@react-navigation/stack";
import ScreenHeader from "../../components/ScreenHeader";

type StrategyDetailScreenProps = {
  navigation: StackNavigationProp<any>;
  route: any;
};

export default function StrategyDetailScreen({
  route,
  navigation,
}: StrategyDetailScreenProps) {
  const { id } = route.params || {};
  const [strategy, setStrategy] = useState<any>(null);
  const [deviation, setDeviation] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDetail();
  }, []);

  const loadDetail = async () => {
    try {
      // 对接真实接口：获取策略详情
      const data = await api.getStrategy(id);
      setStrategy(data);
      if (data?.etf_code && data?.ma_period) {
        try {
          const dev = await api.get(
            `/signal/deviation/${data.etf_code}?ma_period=${data.ma_period}`
          );
          if (dev && typeof dev.deviation === "number") {
            setDeviation(dev.deviation);
          }
        } catch (e) {
          console.error("加载偏离度失败", e);
        }
      }
    } catch (error) {
      console.error("加载策略详情失败", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (status: string) => {
    try {
      await api.updateStrategy(id, { status });
      Alert.alert(
        "成功",
        status === "paused" ? "策略已暂停" : "策略已停止"
      );
      loadDetail();
    } catch (error: any) {
      Alert.alert("失败", error?.message || "操作失败");
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!strategy) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.notFoundText}>策略不存在</Text>
      </View>
    );
  }

  const deviationColor =
    deviation != null && deviation <= -15
      ? colors.fall
      : deviation != null && deviation <= -5
      ? colors.warning
      : colors.textPrimary;

  return (
    <ScrollView style={styles.container}>
      <ScreenHeader
        title={strategy.etf_name}
        subtitle={`代码: ${strategy.etf_code}`}
        onBack={() => navigation.goBack()}
      />

      {/* 偏离度指示器 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>当前偏离度</Text>
        <View style={styles.deviationCard}>
          <Text style={[styles.deviationValue, { color: deviationColor }]}>
            {deviation != null ? `${deviation.toFixed(2)}%` : "--%"}
          </Text>
          <Text style={styles.deviationHint}>
            {deviation != null
              ? deviation <= -15
                ? "深度低位区"
                : deviation <= -5
                ? "低位区"
                : "正常区间"
              : "暂无数据"}
          </Text>
        </View>
      </View>

      {/* 统计卡片 */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {strategy.today_trade_count || 0}
          </Text>
          <Text style={styles.statLabel}>今日交易</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {(strategy.total_invested || 0).toFixed(0)}
          </Text>
          <Text style={styles.statLabel}>累计投入</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {strategy.status === "running"
              ? "运行中"
              : strategy.status === "paused"
              ? "已暂停"
              : "已停止"}
          </Text>
          <Text style={styles.statLabel}>状态</Text>
        </View>
      </View>

      {/* 参数列表 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>策略参数</Text>
        <View style={styles.paramCard}>
          <View style={styles.paramRow}>
            <Text style={styles.paramLabel}>均线周期</Text>
            <Text style={styles.paramValue}>MA{strategy.ma_period}</Text>
          </View>
          <View style={styles.paramRow}>
            <Text style={styles.paramLabel}>低位阈值</Text>
            <Text style={styles.paramValue}>{strategy.low_threshold}%</Text>
          </View>
          <View style={styles.paramRow}>
            <Text style={styles.paramLabel}>深度低位阈值</Text>
            <Text style={styles.paramValue}>{strategy.deep_threshold}%</Text>
          </View>
          <View style={styles.paramRow}>
            <Text style={styles.paramLabel}>单次买入金额</Text>
            <Text style={styles.paramValue}>{strategy.buy_amount} 元</Text>
          </View>
          <View style={styles.paramRow}>
            <Text style={styles.paramLabel}>每日最大买入</Text>
            <Text style={styles.paramValue}>{strategy.daily_max} 次</Text>
          </View>
          <View style={styles.paramRow}>
            <Text style={styles.paramLabel}>策略总资金上限</Text>
            <Text style={styles.paramValue}>{strategy.total_limit} 元</Text>
          </View>
        </View>
      </View>

      {/* 操作按钮 */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, styles.backtestBtn]}
          onPress={() => navigation.navigate("CreateStrategy", { strategyId: id })}
        >
          <Text style={[styles.actionText, { color: colors.primary }]}>
            编辑参数
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionBtn, styles.backtestBtn]}
          onPress={() => navigation.navigate("Backtest", { strategyId: id })}
        >
          <Text style={[styles.actionText, { color: colors.primary }]}>
            策略回测
          </Text>
        </TouchableOpacity>
        {strategy.status !== "paused" && strategy.status !== "stopped" && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.pauseBtn]}
            onPress={() => handleUpdateStatus("paused")}
          >
            <Text style={styles.actionText}>暂停策略</Text>
          </TouchableOpacity>
        )}
        {strategy.status !== "stopped" && (
          <TouchableOpacity
            style={[styles.actionBtn, styles.stopBtn]}
            onPress={() => handleUpdateStatus("stopped")}
          >
            <Text style={[styles.actionText, { color: colors.error }]}>
              停止策略
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  notFoundText: { color: colors.textSecondary, fontSize: 16 },
  header: {
    backgroundColor: colors.primary,
    padding: 24,
    paddingTop: 20,
  },
  title: { color: "#FFF", fontSize: 20, fontWeight: "bold", marginBottom: 4 },
  subtitle: { color: "rgba(255,255,255,0.7)", fontSize: 13 },
  section: { margin: 16 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 12,
  },
  deviationCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
  },
  deviationValue: {
    fontSize: 36,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginBottom: 8,
  },
  deviationHint: { color: colors.textHint, fontSize: 13 },
  statsContainer: {
    flexDirection: "row",
    margin: 16,
    marginTop: 0,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginBottom: 4,
  },
  statLabel: { fontSize: 12, color: colors.textHint },
  paramCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    overflow: "hidden",
  },
  paramRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  paramLabel: { color: colors.textSecondary, fontSize: 14 },
  paramValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "500",
  },
  actions: {
    flexDirection: "row",
    margin: 16,
    gap: 12,
    marginBottom: 32,
  },
  actionBtn: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: colors.card,
  },
  backtestBtn: { borderWidth: 1, borderColor: colors.primary },
  pauseBtn: { borderWidth: 1, borderColor: colors.warning },
  stopBtn: { borderWidth: 1, borderColor: colors.error },
  actionText: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textPrimary,
  },
});
