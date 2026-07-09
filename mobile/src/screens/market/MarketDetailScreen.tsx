import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { LineChart } from "react-native-chart-kit";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import { Dimensions } from "react-native";
import ScreenHeader from "../../components/ScreenHeader";

export default function MarketDetailScreen({ route, navigation }: any) {
  const { etfCode } = route.params || {};
  const [loading, setLoading] = useState(true);
  const [marketData, setMarketData] = useState<any>(null);
  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [timeRange, setTimeRange] = useState("1d"); // 1d, 1w, 1m, 3m

  useEffect(() => {
    loadMarketData();
  }, [etfCode, timeRange]);

  const loadMarketData = async () => {
    setLoading(true);
    try {
      // 周期映射：日K/周K/月K/季K -> daily/weekly/monthly
      const period =
        timeRange === "1w"
          ? "weekly"
          : timeRange === "1m" || timeRange === "3m"
          ? "monthly"
          : "daily";

      // 对接真实行情接口：实时数据 + K线（含均线）均由后端返回
      const [realtime, kline] = await Promise.all([
        api.getRealtimeData(etfCode),
        api.getKlineData(etfCode, period),
      ]);
      setMarketData(realtime);
      setHistoricalData(kline || []);
    } catch (error) {
      console.error("加载行情数据失败", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateMA = (data: any[], period: number) => {
    const ma = [];
    for (let i = period - 1; i < data.length; i++) {
      let sum = 0;
      for (let j = i - period + 1; j <= i; j++) {
        sum += data[j].close;
      }
      ma.push({ date: data[i].date, value: sum / period });
    }
    return ma;
  };

  const renderPriceInfo = () => {
    if (
      !marketData ||
      marketData.detail ||
      marketData.current_price == null
    )
      return null;

    const isRise = marketData.change_percent > 0;

    return (
      <View style={styles.priceContainer}>
        <Text
          style={[
            styles.currentPrice,
            { color: isRise ? colors.rise : colors.fall },
          ]}
        >
          {marketData.current_price?.toFixed(3)}
        </Text>
        <View style={styles.priceChange}>
          <Text
            style={[
              styles.changeValue,
              { color: isRise ? colors.rise : colors.fall },
            ]}
          >
            {isRise ? "+" : ""}
            {marketData.change?.toFixed(3)}
          </Text>
          <Text
            style={[
              styles.changePercent,
              { color: isRise ? colors.rise : colors.fall },
            ]}
          >
            {isRise ? "+" : ""}
            {marketData.change_percent?.toFixed(2)}%
          </Text>
        </View>
        <Text style={styles.updateTime}>
          更新时间：{marketData.update_time || "--"}
        </Text>
      </View>
    );
  };

  const renderTimeRangeSelector = () => {
    const ranges = [
      { key: "1d", label: "日K" },
      { key: "1w", label: "周K" },
      { key: "1m", label: "月K" },
      { key: "3m", label: "季K" },
    ];

    return (
      <View style={styles.timeRangeContainer}>
        {ranges.map((range) => (
          <TouchableOpacity
            key={range.key}
            style={[
              styles.timeRangeButton,
              timeRange === range.key && styles.timeRangeButtonActive,
            ]}
            onPress={() => setTimeRange(range.key)}
          >
            <Text
              style={[
                styles.timeRangeText,
                timeRange === range.key && styles.timeRangeTextActive,
              ]}
            >
              {range.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderChart = () => {
    if (historicalData.length === 0) return null;

    const prices = historicalData.map((d) => d.close);
    const ma5 = calculateMA(historicalData, 5).map((item) => item.value);
    const ma10 = calculateMA(historicalData, 10).map((item) => item.value);

    const displayPrices = prices.slice(-30);
    const displayMA5 = ma5.slice(-30);
    const displayMA10 = ma10.slice(-30);

    const chartData = {
      labels: displayPrices.map((_, index) =>
        index % 5 === 0 ? `${index + 1}` : ""
      ),
      datasets: [
        {
          data: displayPrices,
          color: (opacity = 1) => `rgba(0, 122, 255, ${opacity})`,
          strokeWidth: 2,
        },
        {
          data: displayMA5.length > 0 ? displayMA5 : [0],
          color: (opacity = 1) => `rgba(255, 165, 0, ${opacity})`,
          strokeWidth: 1,
        },
        {
          data: displayMA10.length > 0 ? displayMA10 : [0],
          color: (opacity = 1) => `rgba(255, 0, 0, ${opacity})`,
          strokeWidth: 1,
        },
      ],
      legend: ["价格", "MA5", "MA10"],
    };

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>价格走势</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <LineChart
            data={chartData}
            width={Math.max(
              Dimensions.get("window").width - 32,
              displayPrices.length * 20
            )}
            height={220}
            chartConfig={{
              backgroundColor: "#FFFFFF",
              backgroundGradientFrom: "#FFFFFF",
              backgroundGradientTo: "#FFFFFF",
              decimalPlaces: 3,
              color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
              style: {
                borderRadius: 16,
              },
              propsForDots: {
                r: 0,
              },
            }}
            bezier
            style={styles.chart}
          />
        </ScrollView>
      </View>
    );
  };

  const renderTechnicalIndicators = () => {
    if (historicalData.length === 0) return null;

    const ma5 = calculateMA(historicalData, 5);
    const ma10 = calculateMA(historicalData, 10);
    const ma20 = calculateMA(historicalData, 20);

    return (
      <View style={styles.indicatorsContainer}>
        <Text style={styles.indicatorsTitle}>技术指标</Text>
        <View style={styles.indicatorsGrid}>
          <View style={styles.indicatorItem}>
            <Text style={styles.indicatorLabel}>MA5</Text>
            <Text style={styles.indicatorValue}>
              {ma5.length > 0 ? ma5[ma5.length - 1].value.toFixed(3) : "--"}
            </Text>
          </View>
          <View style={styles.indicatorItem}>
            <Text style={styles.indicatorLabel}>MA10</Text>
            <Text style={styles.indicatorValue}>
              {ma10.length > 0
                ? ma10[ma10.length - 1].value.toFixed(3)
                : "--"}
            </Text>
          </View>
          <View style={styles.indicatorItem}>
            <Text style={styles.indicatorLabel}>MA20</Text>
            <Text style={styles.indicatorValue}>
              {ma20.length > 0
                ? ma20[ma20.length - 1].value.toFixed(3)
                : "--"}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <ScreenHeader
        title={etfCode || "ETF详情"}
        subtitle="实时行情"
        onBack={() => navigation.goBack()}
      />

      {renderPriceInfo()}
      {renderTimeRangeSelector()}
      {renderChart()}
      {renderTechnicalIndicators()}

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate("CreateStrategy")}
        >
          <Text style={styles.actionButtonText}>创建策略</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F6FA",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  priceContainer: {
    backgroundColor: "#FFF",
    padding: 20,
    margin: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  currentPrice: {
    fontSize: 48,
    fontWeight: "bold",
    marginBottom: 8,
  },
  priceChange: {
    flexDirection: "row",
    gap: 12,
  },
  changeValue: {
    fontSize: 18,
    fontWeight: "600",
  },
  changePercent: {
    fontSize: 18,
    fontWeight: "600",
  },
  updateTime: {
    fontSize: 12,
    color: colors.textHint,
    marginTop: 8,
  },
  timeRangeContainer: {
    flexDirection: "row",
    padding: 16,
    gap: 8,
  },
  timeRangeButton: {
    flex: 1,
    padding: 8,
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timeRangeButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timeRangeText: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  timeRangeTextActive: {
    color: "#FFF",
  },
  chartContainer: {
    margin: 16,
    padding: 16,
    backgroundColor: "#FFF",
    borderRadius: 12,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  indicatorsContainer: {
    margin: 16,
    padding: 16,
    backgroundColor: "#FFF",
    borderRadius: 12,
  },
  indicatorsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 12,
  },
  indicatorsGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  indicatorItem: {
    alignItems: "center",
  },
  indicatorLabel: {
    fontSize: 12,
    color: "#666",
    marginBottom: 4,
  },
  indicatorValue: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  actions: {
    padding: 16,
    marginBottom: 32,
  },
  actionButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  actionButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
