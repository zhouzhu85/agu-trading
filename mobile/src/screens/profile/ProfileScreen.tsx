import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator } from "react-native";
import { colors } from "../../theme/colors";
import { useAuthStore } from "../../store/authStore";
import { api } from "../../services/api";

interface UserProfile {
  id: string;
  phone: string;
  real_name: string | null;
  is_real_name_verified: boolean;
  risk_level: string;
  risk_level_name: string;
}

export default function ProfileScreen({ navigation }: any) {
  const { user, logout } = useAuthStore();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await api.client.get("/user/profile");
      setProfile(response.data);
    } catch (error) {
      console.error("加载用户信息失败", error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("提示", "确定要退出登录吗？", [
      { text: "取消", style: "cancel" },
      { text: "确定", onPress: logout },
    ]);
  };

  const getRiskLevelColor = (level: string) => {
    const colors: { [key: string]: string } = {
      untested: "#999",
      conservative: "#2196F3",
      stable: "#4CAF50",
      balanced: "#FF9800",
      aggressive: "#FF5722",
      radical: "#F44336",
    };
    return colors[level] || "#999";
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* 用户信息卡 */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{(user?.phone || "U")[0]}</Text>
        </View>
        <Text style={styles.phone}>{user?.phone || "--"}</Text>
        {profile && (
          <View style={[styles.riskBadge, { backgroundColor: getRiskLevelColor(profile.risk_level) + "30" }]}>
            <Text style={[styles.riskText, { color: "#FFF" }]}>
              风险等级：{profile.risk_level_name}
            </Text>
          </View>
        )}
      </View>

      {/* 菜单列表 */}
      <View style={styles.menuSection}>
        <Text style={styles.menuSectionTitle}>账户设置</Text>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("BrokerBinding")}
        >
          <Text style={styles.menuIcon}>🔗</Text>
          <Text style={styles.menuText}>券商绑定</Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("RiskAssessment")}
        >
          <Text style={styles.menuIcon}>📋</Text>
          <Text style={styles.menuText}>
            风险测评
            {profile && profile.risk_level !== "untested" && (
              <Text style={{ color: colors.success }}> ✓</Text>
            )}
          </Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("RealNameAuth")}
        >
          <Text style={styles.menuIcon}>✅</Text>
          <Text style={styles.menuText}>
            实名认证
            {profile && profile.is_real_name_verified && (
              <Text style={{ color: colors.success }}> ✓</Text>
            )}
          </Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.menuSection}>
        <Text style={styles.menuSectionTitle}>交易设置</Text>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("RiskSettings")}
        >
          <Text style={styles.menuIcon}>🛡️</Text>
          <Text style={styles.menuText}>风控设置</Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("Notifications")}
        >
          <Text style={styles.menuIcon}>🔔</Text>
          <Text style={styles.menuText}>通知设置</Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.menuSection}>
        <Text style={styles.menuSectionTitle}>其他</Text>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("Document", { type: "help" })}
        >
          <Text style={styles.menuIcon}>❓</Text>
          <Text style={styles.menuText}>使用帮助</Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("Document", { type: "agreement" })}
        >
          <Text style={styles.menuIcon}>📄</Text>
          <Text style={styles.menuText}>用户协议</Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("Document", { type: "privacy" })}
        >
          <Text style={styles.menuIcon}>🔒</Text>
          <Text style={styles.menuText}>隐私政策</Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("Document", { type: "risk" })}
        >
          <Text style={styles.menuIcon}>⚠️</Text>
          <Text style={styles.menuText}>风险揭示书</Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.menuItem}
          onPress={() => navigation.navigate("Document", { type: "about" })}
        >
          <Text style={styles.menuIcon}>ℹ️</Text>
          <Text style={styles.menuText}>关于我们</Text>
          <Text style={styles.menuArrow}>›</Text>
        </TouchableOpacity>
      </View>

      {/* 退出登录 */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>退出登录</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.primary,
    alignItems: "center",
    padding: 32,
    paddingTop: 60,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  avatarText: {
    color: "#FFF",
    fontSize: 24,
    fontWeight: "bold",
  },
  phone: {
    color: "#FFF",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  riskBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  riskText: {
    color: "#FFF",
    fontSize: 12,
  },
  menuSection: {
    margin: 16,
    marginBottom: 0,
    backgroundColor: colors.card,
    borderRadius: 12,
    overflow: "hidden",
  },
  menuSectionTitle: {
    fontSize: 13,
    color: colors.textHint,
    padding: 12,
    paddingBottom: 4,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  menuIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  menuText: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
  },
  menuArrow: {
    color: colors.textHint,
    fontSize: 18,
  },
  logoutButton: {
    margin: 24,
    padding: 14,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 12,
  },
  logoutText: {
    color: colors.error,
    fontSize: 15,
    fontWeight: "500",
  },
});
