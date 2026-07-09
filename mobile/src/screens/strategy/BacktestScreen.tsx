import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import ScreenHeader from "../../components/ScreenHeader";

export default function BacktestScreen({ route, navigation }: any) {
  const { strategyId } = route.params;
  const [period, setPeriod] = useState("1y");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleRunBacktest = async () => {
    setLoading(true);
    try {
      const response = await api.client.post(`/backtest/run/${strategyId}`, null, {
        params: { period },
      });
      setResult(response.data);
    } catch (error: any) {
      alert(error.response?.data?.detail || "回测失败");
    } finally {
      setLoading(false);
    }
  };

  const renderMetrics = () => {
    if (!result) return null;

    return (
      <View style={styles.metricsContainer}>
        <Text style={styles.sectionTitle}>回测结果</Text>

        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {result.total_return?.toFixed(2)}%
            </Text>
            <Text style={styles.metricLabel}>总收益率</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {result.annual_return?.toFixed(2)}%
            </Text>
            <Text style={styles.metricLabel}>年化收益</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={[styles.metricValue, { color: result.max_drawdown < 0 ? "#F44336" : "#4CAF50" }]}>
              {result.max_drawdown?.toFixed(2)}%
            </Text>
            <Text style={styles.metricLabel}>最大回撤</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {result.sharpe_ratio?.toFixed(2)}
            </Text>
            <Text style={styles.metricLabel}>夏普比率</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {result.win_rate?.toFixed(2)}%
            </Text>
            <Text style={styles.metricLabel}>胜率</Text>
          </View>

          <View style={styles.metricCard}>
            <Text style={styles.metricValue}>
              {result.total_trades}
            </Text>
            <Text style={styles.metricLabel}>交易次数</Text>
          </View>
        </View>

        <View style={styles.capitalInfo}>
          <Text style={styles.capitalText}>
            初始资金：{result.initial_capital?.toFixed(2)} 元
          </Text>
          <Text style={styles.capitalText}>
            最终资产：{result.final_value?.toFixed(2)} 元
          </Text>
        </View>
      </View>
    );
  };

  const renderTrades = () => {
    if (!result || !result.trades || result.trades.length === 0) {
      return null;
    }

    return (
      <View style={styles.tradesContainer}>
        <Text style={styles.sectionTitle}>交易记录</Text>

        {result.trades.map((trade: any, index: number) => (
          <View key={index} style={styles.tradeCard}>
            <View style={styles.tradeHeader}>
              <Text style={[styles.tradeAction, { color: trade.action === "buy" ? "#F44336" : "#4CAF50" }]}>
                {trade.action === "buy" ? "买入" : "卖出"}
              </Text>
              <Text style={styles.tradeDate}>
                {new Date(trade.date).toLocaleDateString()}
              </Text>
            </View>
            <View style={styles.tradeDetails}>
              <Text style={styles.tradeDetail}>
                价格：{trade.price?.toFixed(2)}
              </Text>
              <Text style={styles.tradeDetail}>
                份额：{trade.shares?.toFixed(2)}
              </Text>
              <Text style={styles.tradeDetail}>
                金额：{trade.amount?.toFixed(2)}
              </Text>
              {trade.profit && (
                <Text style={[styles.tradeDetail, { color: trade.profit > 0 ? "#4CAF50" : "#F44336" }]}>
                  盈亏：{trade.profit?.toFixed(2)}
                </Text>
              )}
            </View>
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="策略回测"
        subtitle="基于历史数据评估策略性能"
        onBack={() => navigation.goBack()}
      />

      <ScrollView style={styles.content}>
        <View style={styles.configSection}>
          <Text style={styles.sectionTitle}>回测配置</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>回测周期</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={period}
                onValueChange={(value) => setPeriod(value)}
                style={styles.picker}
              >
                <Picker.Item label="1年" value="1y" />
                <Picker.Item label="2年" value="2y" />
                <Picker.Item label="3年" value="3y" />
              </Picker>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.runButton, loading && styles.runButtonDisabled]}
            onPress={handleRunBacktest}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.runButtonText}>运行回测</Text>
            )}
          </TouchableOpacity>
        </View>

        {renderMetrics()}
        {renderTrades()}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F6FA",
  },
  header: {
    backgroundColor: colors.primary,
    padding: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#FFF",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },
  content: {
    flex: 1,
    padding: 16,
  },
  configSection: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  pickerContainer: {
    backgroundColor: "#F5F6FA",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    overflow: "hidden",
  },
  picker: {
    height: 50,
  },
  runButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  runButtonDisabled: {
    opacity: 0.6,
  },
  runButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  metricsContainer: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  metricCard: {
    flex: 0.48,
    backgroundColor: "#F5F6FA",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    alignItems: "center",
  },
  metricValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.primary,
    marginBottom: 4,
  },
  metricLabel: {
    fontSize: 12,
    color: "#666",
  },
  capitalInfo: {
    marginTop: 12,
    padding: 12,
    backgroundColor: "#F5F6FA",
    borderRadius: 8,
  },
  capitalText: {
    fontSize: 14,
    color: "#333",
    marginBottom: 4,
  },
  tradesContainer: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  tradeCard: {
    backgroundColor: "#F5F6FA",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  tradeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  tradeAction: {
    fontSize: 16,
    fontWeight: "bold",
  },
  tradeDate: {
    fontSize: 12,
    color: "#666",
  },
  tradeDetails: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  tradeDetail: {
    fontSize: 12,
    color: "#666",
    marginRight: 12,
    marginBottom: 4,
  },
});
