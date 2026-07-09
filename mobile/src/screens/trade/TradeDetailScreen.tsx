import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  TextInput,
} from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import ScreenHeader from "../../components/ScreenHeader";

export default function TradeDetailScreen({ route, navigation }: any) {
  const { orderId } = route.params;
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selling, setSelling] = useState(false);
  const [sellPrice, setSellPrice] = useState("");
  const [sellShares, setSellShares] = useState("");

  useEffect(() => {
    loadOrderDetail();
  }, []);

  const loadOrderDetail = async () => {
    try {
      const data = await api.get(`/trade/orders/${orderId}`);
      setOrder(data);
      if (data.filled_price) {
        setSellPrice(data.filled_price.toString());
      }
    } catch (error) {
      console.error("加载订单详情失败", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSell = async () => {
    if (!sellPrice || isNaN(parseFloat(sellPrice))) {
      Alert.alert("提示", "请输入有效的卖出价格");
      return;
    }

    const price = parseFloat(sellPrice);
    const shares = sellShares ? parseFloat(sellShares) : null;

    Alert.alert(
      "确认卖出",
      `卖出价格：¥${price.toFixed(3)}\n卖出份额：${shares || "全部"}`,
      [
        { text: "取消", style: "cancel" },
        {
          text: "确认",
          onPress: async () => {
            try {
              setSelling(true);
              // 需要先获取持仓ID
              const positions = await api.getPositions();
              const position = positions.find(
                (p: any) => p.etf_code === order.etf_code
              );
              if (!position) {
                Alert.alert("错误", "未找到对应持仓");
                return;
              }

              await api.post("/trade/sell", {
                position_id: position.id,
                sell_price: price,
                sell_shares: shares,
              });

              Alert.alert("成功", "卖出订单已提交");
              loadOrderDetail();
            } catch (error: any) {
              Alert.alert("失败", error.message || "卖出失败");
            } finally {
              setSelling(false);
            }
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "filled":
        return colors.success;
      case "pending":
        return colors.warning;
      case "failed":
        return colors.error;
      case "cancelled":
        return colors.textHint;
      default:
        return colors.textHint;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "filled":
        return "已成交";
      case "pending":
        return "待成交";
      case "failed":
        return "失败";
      case "cancelled":
        return "已撤销";
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>订单不存在</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ScreenHeader title="交易详情" onBack={() => navigation.goBack()} />
      {/* 成交信息区 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>成交信息</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.label}>ETF</Text>
            <Text style={styles.value}>
              {order.etf_name} ({order.etf_code})
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>方向</Text>
            <Text
              style={[
                styles.value,
                { color: order.direction === "buy" ? colors.rise : colors.fall },
              ]}
            >
              {order.direction === "buy" ? "买入" : "卖出"}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>成交价格</Text>
            <Text style={styles.value}>¥{order.filled_price?.toFixed(3)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>成交金额</Text>
            <Text style={styles.value}>¥{order.amount?.toFixed(2)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>份额</Text>
            <Text style={styles.value}>{order.shares?.toFixed(2)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>手续费</Text>
            <Text style={styles.value}>¥{order.fee?.toFixed(2)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>状态</Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(order.status) + "20" },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusColor(order.status) },
                ]}
              >
                {getStatusText(order.status)}
              </Text>
            </View>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>成交时间</Text>
            <Text style={styles.value}>
              {order.filled_at
                ? new Date(order.filled_at).toLocaleString()
                : "-"}
            </Text>
          </View>
        </View>
      </View>

      {/* 风控信息 */}
      {!order.risk_check_passed && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>风控信息</Text>
          <View style={styles.riskCard}>
            <Text style={styles.riskText}>
              ⚠️ {order.risk_check_detail}
            </Text>
          </View>
        </View>
      )}

      {/* 卖出操作（仅买入订单且已成交可卖出） */}
      {order.direction === "buy" && order.status === "filled" && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>卖出操作</Text>
          <View style={styles.sellCard}>
            <View style={styles.inputRow}>
              <Text style={styles.inputLabel}>卖出价格</Text>
              <TextInput
                style={styles.input}
                value={sellPrice}
                onChangeText={setSellPrice}
                placeholder="输入卖出价格"
                keyboardType="numeric"
              />
            </View>
            <View style={styles.inputRow}>
              <Text style={styles.inputLabel}>卖出份额</Text>
              <TextInput
                style={styles.input}
                value={sellShares}
                onChangeText={setSellShares}
                placeholder="留空表示全部卖出"
                keyboardType="numeric"
              />
            </View>
            <TouchableOpacity
              style={[styles.sellButton, selling && styles.sellButtonDisabled]}
              onPress={handleSell}
              disabled={selling}
            >
              <Text style={styles.sellButtonText}>
                {selling ? "提交中..." : "确认卖出"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  empty: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyText: {
    color: colors.textHint,
    fontSize: 16,
  },
  section: {
    margin: 12,
    marginBottom: 0,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 8,
  },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  label: {
    color: colors.textHint,
    fontSize: 14,
  },
  value: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "500",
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
  riskCard: {
    backgroundColor: "#FFF7E6",
    borderRadius: 8,
    padding: 12,
  },
  riskText: {
    color: colors.warning,
    fontSize: 13,
  },
  sellCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
  },
  inputRow: {
    marginBottom: 16,
  },
  inputLabel: {
    color: colors.textHint,
    fontSize: 13,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: colors.textPrimary,
  },
  sellButton: {
    backgroundColor: colors.fall,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  sellButtonDisabled: {
    opacity: 0.5,
  },
  sellButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
