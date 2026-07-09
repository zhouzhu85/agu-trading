import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import ScreenHeader from "../../components/ScreenHeader";

interface SettingItem {
  key: string;
  title: string;
  desc: string;
  enabled: boolean;
}

const DEFAULT_SETTINGS: SettingItem[] = [
  { key: "signal_trade", title: "信号触发与交易成功", desc: "低位信号触发并自动成交后通知", enabled: true },
  { key: "trade_failed", title: "交易失败", desc: "下单失败或拒绝时通知", enabled: true },
  { key: "risk_reject", title: "风控拦截", desc: "触发风控规则被拦截时通知", enabled: true },
  { key: "status_change", title: "策略状态变更", desc: "策略暂停 / 停止 / 过期时通知", enabled: true },
  { key: "daily_summary", title: "每日摘要", desc: "每日策略运行情况汇总", enabled: false },
];

export default function NotificationSettingsScreen({ navigation }: any) {
  const [settings, setSettings] = useState<SettingItem[]>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const d = await api.getNotificationSettings();
      if (d?.settings && typeof d.settings === "object") {
        setSettings(
          DEFAULT_SETTINGS.map((s) => ({
            ...s,
            enabled: d.settings[s.key] ?? s.enabled,
          }))
        );
      }
    } catch (e) {
      // 接口未就绪时使用默认配置
    } finally {
      setLoading(false);
    }
  };

  const toggle = (key: string) => {
    setSettings((prev) =>
      prev.map((s) => (s.key === key ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    const payload = {
      settings: settings.reduce((acc: any, s) => {
        acc[s.key] = s.enabled;
        return acc;
      }, {}),
    };
    try {
      await api.updateNotificationSettings(payload);
      Alert.alert("成功", "通知设置已保存");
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
      <ScreenHeader title="通知设置" onBack={() => navigation.goBack()} />

      <ScrollView style={styles.content}>
        <Text style={styles.hint}>
          开启后，相关事件将通过系统推送通知您
        </Text>
        <View style={styles.card}>
          {settings.map((s, idx) => (
            <View key={s.key}>
              {idx > 0 && <View style={styles.divider} />}
              <View style={styles.row}>
                <View style={styles.textWrap}>
                  <Text style={styles.rowTitle}>{s.title}</Text>
                  <Text style={styles.rowDesc}>{s.desc}</Text>
                </View>
                <Switch
                  value={s.enabled}
                  onValueChange={() => toggle(s.key)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor="#FFF"
                />
              </View>
            </View>
          ))}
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
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
  content: { flex: 1, padding: 16 },
  hint: {
    fontSize: 12,
    color: colors.textHint,
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 4,
    marginBottom: 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  textWrap: { flex: 1, marginRight: 12 },
  rowTitle: { fontSize: 15, fontWeight: "500", color: colors.textPrimary },
  rowDesc: {
    fontSize: 12,
    color: colors.textHint,
    marginTop: 4,
    lineHeight: 18,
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
