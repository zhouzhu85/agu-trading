import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { colors } from "../../theme/colors";
import { useAuthStore } from "../../store/authStore";
import { api } from "../../services/api";
import { StackNavigationProp } from "@react-navigation/stack";
import { Ionicons } from "@expo/vector-icons";

type HomeScreenProps = {
  navigation: StackNavigationProp<any>;
};

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { user, logout } = useAuthStore();
  const [loading, setLoading] = useState(true);
  const [portfolio, setPortfolio] = useState<any>(null);
  const [runningCount, setRunningCount] = useState(0);
  const [todayTradeCount, setTodayTradeCount] = useState(0);
  const [signals, setSignals] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    loadHome();
  }, []);

  const loadHome = async () => {
    try {
      // 对接真实接口：资产汇总、策略列表、订单、信号
      const [pf, strategies, orders, sig] = await Promise.all([
        api.getPortfolio().catch(() => null),
        api.getStrategies().catch(() => ({ items: [] })),
        api.getOrders().catch(() => []),
        api.get("/signal/list?days=1").catch(() => []),
      ]);
      setPortfolio(pf);
      const items: any[] = strategies?.items || [];
      setRunningCount(items.filter((s) => s.status === "running").length);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      setTodayTradeCount(
        (orders || []).filter((o: any) => new Date(o.created_at) >= today)
          .length
      );
      setSignals(sig || []);
    } catch (error) {
      console.error("加载首页数据失败", error);
    } finally {
      setLoading(false);
    }

    // 未读消息数（用于铃铛红点）
    try {
      const res = await api.client.get("/notification/unread-count");
      setUnreadCount(res.data?.unread_count || 0);
    } catch (e) {
      // 接口未实现时忽略
    }
  };

  const totalAssets = portfolio?.total_market_value;
  const todayProfit = portfolio?.total_profit;
  const profitPercent = portfolio?.total_profit_percent;

  return (
    <ScrollView style={styles.container}>
      {/* 顶部资产区域 */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.greeting}>你好，{user?.phone || "用户"}</Text>
          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => navigation.navigate("MessageCenter")}
          >
            <Ionicons name="notifications-outline" size={24} color="#FFF" />
            {unreadCount > 0 && <View style={styles.bellDot} />}
          </TouchableOpacity>
        </View>
        <Text style={styles.totalAssets}>
          {loading
            ? "--"
            : totalAssets != null
            ? `¥${totalAssets.toFixed(2)}`
            : "--"}
        </Text>
        <Text style={styles.assetsLabel}>总资产（元）</Text>
        <View style={styles.todayProfit}>
          <Text style={styles.profitLabel}>今日盈亏</Text>
          <Text
            style={[
              styles.profitValue,
              {
                color:
                  todayProfit > 0
                    ? colors.rise
                    : todayProfit < 0
                    ? colors.fall
                    : "#FFF",
              },
            ]}
          >
            {loading || todayProfit == null
              ? "--"
              : `${todayProfit >= 0 ? "+" : ""}${todayProfit.toFixed(2)} (${
                  profitPercent?.toFixed(2)
                }%)`}
          </Text>
        </View>
      </View>

      {/* 统计卡片 */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {loading ? "--" : runningCount}
          </Text>
          <Text style={styles.statLabel}>运行中策略</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{loading ? "--" : signals.length}</Text>
          <Text style={styles.statLabel}>今日信号</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {loading ? "--" : todayTradeCount}
          </Text>
          <Text style={styles.statLabel}>今日交易</Text>
        </View>
      </View>

      {/* 快捷操作 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>快捷操作</Text>
        <View style={styles.actionGrid}>
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate("CreateStrategy")}
          >
            <Text style={styles.actionIcon}>📊</Text>
            <Text style={styles.actionText}>创建策略</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate("MarketList")}
          >
            <Text style={styles.actionIcon}>🔍</Text>
            <Text style={styles.actionText}>搜索ETF</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate("MarketList")}
          >
            <Text style={styles.actionIcon}>📈</Text>
            <Text style={styles.actionText}>行情查看</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionItem} onPress={logout}>
            <Text style={styles.actionIcon}>🚪</Text>
            <Text style={styles.actionText}>退出登录</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 最近信号 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>最近信号</Text>
        {!loading && signals.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>暂无信号记录</Text>
            <Text style={styles.emptyHint}>创建策略后，系统将自动检测信号</Text>
          </View>
        ) : (
          signals.slice(0, 5).map((s: any) => (
            <TouchableOpacity
              key={s.id}
              style={styles.signalItem}
              onPress={() =>
                s.strategy_id && navigation.navigate("StrategyDetail", { id: s.strategy_id })
              }
            >
              <View>
                <Text style={styles.signalType}>
                  {s.signal_type === "buy"
                    ? "买入信号"
                    : s.signal_type === "sell"
                    ? "卖出信号"
                    : s.signal_type}
                </Text>
                <Text style={styles.signalSub}>
                  偏离度 {s.deviation != null ? `${s.deviation.toFixed(2)}%` : "--"}
                </Text>
              </View>
              <Text style={styles.signalTime}>
                {new Date(s.created_at).toLocaleDateString()}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.primary,
    padding: 24,
    paddingTop: 60,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  bellBtn: {
    position: "relative",
    padding: 4,
  },
  bellDot: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.error,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  greeting: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
    marginBottom: 8,
  },
  totalAssets: {
    color: "#FFF",
    fontSize: 36,
    fontWeight: "bold",
    marginBottom: 4,
  },
  assetsLabel: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 12,
    marginBottom: 16,
  },
  todayProfit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  profitLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 13,
  },
  profitValue: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  statsContainer: {
    flexDirection: "row",
    margin: 16,
    marginTop: -20,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textHint,
  },
  section: {
    margin: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 12,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  actionItem: {
    flex: 0.48,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  actionIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  emptyState: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  emptyHint: {
    fontSize: 12,
    color: colors.textHint,
  },
  signalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  signalType: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  signalSub: {
    fontSize: 12,
    color: colors.textHint,
    marginTop: 4,
  },
  signalTime: {
    fontSize: 12,
    color: colors.textHint,
  },
});
