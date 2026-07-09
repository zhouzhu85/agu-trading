import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from "react-native";
import { Picker } from "@react-native-picker/picker";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import ScreenHeader from "../../components/ScreenHeader";

export default function TradeListScreen({ navigation }: any) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    loadOrders();
  }, [filter]);

  const loadOrders = async () => {
    try {
      const status = filter === "all" ? undefined : filter;
      const data = await api.getOrders(status);
      setOrders(data || []);
    } catch (error) {
      console.error("加载订单失败", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "filled": return colors.success;
      case "pending": return colors.warning;
      case "failed": return colors.error;
      case "cancelled": return colors.textHint;
      default: return colors.textHint;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "filled": return "已成交";
      case "pending": return "待成交";
      case "failed": return "失败";
      case "cancelled": return "已撤销";
      default: return status;
    }
  };

  const renderItem = ({ item }: any) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate("TradeDetail", { orderId: item.id })}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.etfName}>{item.etf_name}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + "20" }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusText(item.status)}
          </Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.infoRow}>
          <Text style={styles.label}>方向</Text>
          <Text style={[styles.value, { color: item.direction === "buy" ? colors.rise : colors.fall }]}>
            {item.direction === "buy" ? "买入" : "卖出"}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>价格</Text>
          <Text style={styles.value}>{item.filled_price || item.trigger_price}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>金额</Text>
          <Text style={styles.value}>{item.amount?.toFixed(2)} 元</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>时间</Text>
          <Text style={styles.value}>{new Date(item.created_at).toLocaleString()}</Text>
        </View>
      </View>
      {!item.risk_check_passed && (
        <View style={styles.riskWarning}>
          <Text style={styles.riskText}>⚠️ 风控未通过: {item.risk_check_detail}</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScreenHeader title="交易记录" />
      {/* 筛选栏 */}
      <View style={styles.filterBar}>
        <Picker selectedValue={filter} onValueChange={setFilter} style={styles.picker}>
          <Picker.Item label="全部" value="all" />
          <Picker.Item label="已成交" value="filled" />
          <Picker.Item label="待成交" value="pending" />
          <Picker.Item label="已失败" value="failed" />
        </Picker>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={orders}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>暂无交易记录</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filterBar: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  picker: { height: 50 },
  loader: { flex: 1, justifyContent: "center" },
  list: { padding: 12 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    marginBottom: 12,
    overflow: "hidden",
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
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  etfName: { fontSize: 16, fontWeight: "600", color: colors.textPrimary },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: "500" },
  cardBody: { padding: 16 },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  label: { color: colors.textHint, fontSize: 13 },
  value: { color: colors.textPrimary, fontSize: 13, fontWeight: "500" },
  riskWarning: {
    backgroundColor: "#FFF7E6",
    padding: 8,
    margin: 16,
    marginTop: 0,
    borderRadius: 4,
  },
  riskText: { color: colors.warning, fontSize: 12 },
  empty: { alignItems: "center", padding: 32 },
  emptyText: { color: colors.textHint },
});
