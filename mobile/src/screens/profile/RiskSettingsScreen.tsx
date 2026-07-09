import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import ScreenHeader from "../../components/ScreenHeader";

export default function RiskSettingsScreen({ navigation }: any) {
  const [circuitBreaker, setCircuitBreaker] = useState(false);
  const [dailyLimit, setDailyLimit] = useState("100000");
  const [maxStrategies, setMaxStrategies] = useState("20");
  const [singleMax, setSingleMax] = useState("50000");
  const [intradayMax, setIntradayMax] = useState("200000");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const d = await api.getRiskSettings();
      if (typeof d.circuit_breaker === "boolean") setCircuitBreaker(d.circuit_breaker);
      if (d.daily_limit != null) setDailyLimit(String(d.daily_limit));
      if (d.max_strategies != null) setMaxStrategies(String(d.max_strategies));
      if (d.single_max != null) setSingleMax(String(d.single_max));
      if (d.intraday_max != null) setIntradayMax(String(d.intraday_max));
    } catch (e) {
      // 接口未就绪时使用本地默认值
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateRiskSettings({
        circuit_breaker: circuitBreaker,
        daily_limit: parseFloat(dailyLimit) || 0,
        max_strategies: parseInt(maxStrategies) || 0,
        single_max: parseFloat(singleMax) || 0,
        intraday_max: parseFloat(intradayMax) || 0,
      });
      Alert.alert("成功", "风控设置已保存");
    } catch (error: any) {
      Alert.alert("保存失败", error?.response?.data?.detail || "请稍后重试");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader title="全局风控设置" onBack={() => navigation.goBack()} />

      <ScrollView style={styles.content}>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.rowTitle}>系统级熔断</Text>
              <Text style={styles.rowDesc}>
                全市场异常波动（如指数跌幅 &gt; 5%）时暂停所有策略
              </Text>
            </View>
            <Switch
              value={circuitBreaker}
              onValueChange={setCircuitBreaker}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#FFF"
            />
          </View>
        </View>

        <Text style={styles.groupTitle}>额度限制</Text>
        <View style={styles.card}>
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>单用户日限额（元）</Text>
            <TextInput
              style={styles.input}
              value={dailyLimit}
              onChangeText={setDailyLimit}
              keyboardType="numeric"
              placeholder="100000"
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>单笔金额上限（元）</Text>
            <TextInput
              style={styles.input}
              value={singleMax}
              onChangeText={setSingleMax}
              keyboardType="numeric"
              placeholder="50000"
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>日内累计上限（元）</Text>
            <TextInput
              style={styles.input}
              value={intradayMax}
              onChangeText={setIntradayMax}
              keyboardType="numeric"
              placeholder="200000"
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>最大策略数量</Text>
            <TextInput
              style={styles.input}
              value={maxStrategies}
              onChangeText={setMaxStrategies}
              keyboardType="numeric"
              placeholder="20"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveDisabled]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.saveText}>保存设置</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: { flex: 1, padding: 16 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  groupTitle: {
    fontSize: 13,
    color: colors.textHint,
    marginBottom: 8,
    marginTop: 4,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  switchText: { flex: 1, marginRight: 12 },
  rowTitle: { fontSize: 15, fontWeight: "600", color: colors.textPrimary },
  rowDesc: {
    fontSize: 12,
    color: colors.textHint,
    marginTop: 4,
    lineHeight: 18,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  inputLabel: { flex: 1, fontSize: 14, color: colors.textSecondary },
  input: {
    width: 120,
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 10,
    fontSize: 15,
    color: colors.textPrimary,
    textAlign: "right",
  },
  divider: { height: 1, backgroundColor: colors.divider },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 32,
  },
  saveDisabled: { opacity: 0.6 },
  saveText: { color: "#FFF", fontSize: 16, fontWeight: "600" },
});
