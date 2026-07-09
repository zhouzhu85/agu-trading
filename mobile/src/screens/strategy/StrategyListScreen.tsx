import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import ScreenHeader from "../../components/ScreenHeader";

interface Strategy {
  id: string;
  etf_code: string;
  etf_name: string;
  ma_period: number;
  low_threshold: number;
  status: string;
  total_invested: number;
  today_trade_count: number;
}

export default function StrategyListScreen({ navigation }: any) {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    loadStrategies();
  }, [filter]);

  const loadStrategies = async () => {
    try {
      const status = filter === "all" ? undefined : filter;
      const data = await api.getStrategies(status);
      setStrategies(data.items || []);
    } catch (error) {
      console.error("加载策略失败", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "running": return colors.success;
      case "paused": return colors.warning;
      case "stopped": return colors.textHint;
      default: return colors.textHint;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "running": return "运行中";
      case "paused": return "已暂停";
      case "stopped": return "已停止";
      default: return status;
    }
  };

  const renderItem = ({ item }: { item: Strategy }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate("StrategyDetail", { id: item.id })}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.etfName}>{item.etf_name}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + "20" }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusText(item.status)}
          </Text>
        </View>
      </View>
      <Text style={styles.etfCode}>{item.etf_code} · MA{item.ma_period}</Text>
      <View style={styles.cardStats}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{item.total_invested || 0}</Text>
          <Text style={styles.statLabel}>累计投入</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{item.today_trade_count || 0}</Text>
          <Text style={styles.statLabel}>今日交易</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{item.low_threshold}%</Text>
          <Text style={styles.statLabel}>低位阈值</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="我的策略" />
      {/* 筛选栏 */}
      <View style={styles.filterBar}>
        {["all", "running", "paused", "stopped"].map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterItem, filter === f && styles.filterActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f === "all" ? "全部" : f === "running" ? "运行中" : f === "paused" ? "已暂停" : "已停止"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={strategies}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>暂无策略</Text>
              <TouchableOpacity onPress={() => navigation.navigate("CreateStrategy")}>
                <Text style={styles.emptyAction}>创建第一个策略</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* 创建按钮 */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate("CreateStrategy")}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filterBar: {
    flexDirection: "row",
    padding: 12,
    gap: 8,
    backgroundColor: colors.card,
  },
  filterItem: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: colors.background,
  },
  filterActive: {
    backgroundColor: colors.primary,
  },
  filterText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: "#FFF",
  },
  loader: { flex: 1, justifyContent: "center" },
  list: { padding: 12 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  etfName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "500",
  },
  etfCode: {
    fontSize: 13,
    color: colors.textHint,
    marginBottom: 12,
  },
  cardStats: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  statItem: { alignItems: "center" },
  statValue: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textHint,
  },
  empty: {
    alignItems: "center",
    padding: 32,
  },
  emptyText: {
    color: colors.textHint,
    marginBottom: 8,
  },
  emptyAction: {
    color: colors.primary,
    fontWeight: "500",
  },
  fab: {
    position: "absolute",
    right: 24,
    bottom: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 8,
  },
  fabText: {
    color: "#FFF",
    fontSize: 24,
    fontWeight: "bold",
  },
});
