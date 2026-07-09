import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";

export default function PositionScreen() {
  const [positions, setPositions] = useState<any[]>([]);
  const [portfolio, setPortfolio] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // 对接真实接口：持仓列表 + 资产汇总
      const [pos, pf] = await Promise.all([
        api.getPositions().catch(() => []),
        api.getPortfolio().catch(() => null),
      ]);
      setPositions(pos || []);
      setPortfolio(pf);
    } catch (error) {
      console.error("加载持仓失败", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const totalMarketValue = portfolio?.total_market_value;
  const totalProfit = portfolio?.total_profit;
  const totalProfitPercent = portfolio?.total_profit_percent;

  return (
    <ScrollView style={styles.container}>
      {/* 持仓汇总 */}
      <View style={styles.header}>
        <Text style={styles.headerLabel}>持仓总市值（元）</Text>
        <Text style={styles.totalValue}>
          {totalMarketValue != null
            ? `¥${totalMarketValue.toFixed(2)}`
            : "--"}
        </Text>
        <View style={styles.profitRow}>
          <View style={styles.profitItem}>
            <Text style={styles.profitLabel}>总盈亏</Text>
            <Text
              style={[
                styles.profitValue,
                {
                  color:
                    totalProfit > 0
                      ? colors.rise
                      : totalProfit < 0
                      ? colors.fall
                      : colors.textHint,
                },
              ]}
            >
              {totalProfit != null
                ? `${totalProfit >= 0 ? "+" : ""}${totalProfit.toFixed(2)}`
                : "--"}
            </Text>
          </View>
          <View style={styles.profitItem}>
            <Text style={styles.profitLabel}>收益率</Text>
            <Text
              style={[
                styles.profitValue,
                {
                  color:
                    totalProfitPercent > 0
                      ? colors.rise
                      : totalProfitPercent < 0
                      ? colors.fall
                      : colors.textHint,
                },
              ]}
            >
              {totalProfitPercent != null
                ? `${totalProfitPercent >= 0 ? "+" : ""}${totalProfitPercent.toFixed(2)}%`
                : "--"}
            </Text>
          </View>
        </View>
      </View>

      {/* 持仓列表 */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>我的持仓（{positions.length}）</Text>
        {positions.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>暂无持仓</Text>
            <Text style={styles.emptyHint}>
              策略执行买入后，持仓将在此显示
            </Text>
          </View>
        ) : (
          positions.map((p) => {
            const pl = p.profit_loss;
            const plPercent = p.profit_loss_percent;
            return (
              <View key={p.id} style={styles.positionCard}>
                <View style={styles.positionHeader}>
                  <Text style={styles.positionName}>{p.etf_name}</Text>
                  <Text style={styles.positionCode}>{p.etf_code}</Text>
                </View>
                <View style={styles.positionRow}>
                  <Text style={styles.positionLabel}>持仓份额</Text>
                  <Text style={styles.positionValue}>{p.shares}</Text>
                </View>
                <View style={styles.positionRow}>
                  <Text style={styles.positionLabel}>成本价</Text>
                  <Text style={styles.positionValue}>
                    {p.avg_cost?.toFixed(3)}
                  </Text>
                </View>
                <View style={styles.positionRow}>
                  <Text style={styles.positionLabel}>现价</Text>
                  <Text style={styles.positionValue}>
                    {p.current_price?.toFixed(3)}
                  </Text>
                </View>
                <View style={styles.positionRow}>
                  <Text style={styles.positionLabel}>市值</Text>
                  <Text style={styles.positionValue}>
                    {p.market_value?.toFixed(2)}
                  </Text>
                </View>
                <View style={styles.positionRow}>
                  <Text style={styles.positionLabel}>盈亏</Text>
                  <Text
                    style={[
                      styles.positionValue,
                      {
                        color:
                          pl > 0
                            ? colors.rise
                            : pl < 0
                            ? colors.fall
                            : colors.textHint,
                      },
                    ]}
                  >
                    {pl != null
                      ? `${pl >= 0 ? "+" : ""}${pl.toFixed(2)} (${plPercent?.toFixed(2)}%)`
                      : "--"}
                  </Text>
                </View>
              </View>
            );
          })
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
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    backgroundColor: colors.primary,
    padding: 24,
    paddingTop: 60,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 13,
    marginBottom: 8,
  },
  totalValue: {
    color: "#FFF",
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 16,
  },
  profitRow: {
    flexDirection: "row",
    gap: 32,
  },
  profitItem: {
    alignItems: "flex-start",
  },
  profitLabel: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    marginBottom: 4,
  },
  profitValue: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "600",
  },
  section: {
    margin: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 12,
  },
  emptyState: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 32,
    alignItems: "center",
  },
  emptyText: {
    color: colors.textSecondary,
    marginBottom: 4,
  },
  emptyHint: {
    color: colors.textHint,
    fontSize: 12,
  },
  positionCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  positionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  positionName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  positionCode: {
    fontSize: 13,
    color: colors.textHint,
  },
  positionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  positionLabel: {
    fontSize: 13,
    color: colors.textHint,
  },
  positionValue: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textPrimary,
  },
});
