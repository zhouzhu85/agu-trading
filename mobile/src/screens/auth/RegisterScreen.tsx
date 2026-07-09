import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useAuthStore } from "../../store/authStore";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";

export default function RegisterScreen({ navigation }: any) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const { register } = useAuthStore();

  // 倒计时
  useEffect(() => {
    if (countdown > 0) {
      timerRef.current = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [countdown]);

  const handleSendCode = async () => {
    if (!validateEmail(email)) return;
    setLoading(true);
    try {
      await api.sendEmailCode(email);
      setCodeSent(true);
      setCountdown(60);
      Alert.alert("成功", `验证码已发送至 ${email}`);
    } catch (error: any) {
      Alert.alert(
        "错误",
        error.response?.data?.detail || error.message || "发送失败"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!validateEmail(email)) return;

    if (password.length < 6) {
      Alert.alert("提示", "密码长度不能少于6位");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("提示", "两次密码输入不一致");
      return;
    }
    if (code.length < 4) {
      Alert.alert("提示", "请输入邮箱验证码");
      return;
    }

    setLoading(true);
    try {
      await register(email, password, code);
      Alert.alert("注册成功", "欢迎加入！", [
        {
          text: "确定",
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error: any) {
      Alert.alert(
        "注册失败",
        error.response?.data?.detail || error.message || "注册失败"
      );
    } finally {
      setLoading(false);
    }
  };

  const validateEmail = (email: string): boolean => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!re.test(email)) {
      Alert.alert("提示", "请输入正确的邮箱地址");
      return false;
    }
    return true;
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>创建账号</Text>
          <Text style={styles.subtitle}>使用邮箱注册 ETF 量化交易系统</Text>
        </View>

        <View style={styles.form}>
          {/* 邮箱 */}
          <Text style={styles.label}>邮箱</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入邮箱地址"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />

          {/* 密码 */}
          <Text style={styles.label}>设置密码</Text>
          <TextInput
            style={styles.input}
            placeholder="至少6位密码"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          {/* 确认密码 */}
          <Text style={styles.label}>确认密码</Text>
          <TextInput
            style={styles.input}
            placeholder="再次输入密码"
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />

          {/* 邮箱验证码 */}
          <Text style={styles.label}>邮箱验证码</Text>
          <View style={styles.codeRow}>
            <TextInput
              style={[styles.input, styles.codeInput]}
              placeholder="请输入验证码"
              keyboardType="number-pad"
              value={code}
              onChangeText={setCode}
              maxLength={6}
            />
            <TouchableOpacity
              style={[
                styles.sendCodeBtn,
                (countdown > 0 || loading) && styles.sendCodeBtnDisabled,
              ]}
              onPress={handleSendCode}
              disabled={countdown > 0 || loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.sendCodeText}>
                  {countdown > 0 ? `${countdown}s` : codeSent ? "重新发送" : "发送验证码"}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* 注册按钮 */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.buttonText}>注册</Text>
            )}
          </TouchableOpacity>

          {/* 已有账号 */}
          <TouchableOpacity
            style={styles.loginLink}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.loginText}>
              已有账号？<Text style={styles.loginHighlight}>返回登录</Text>
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            注册即表示同意《用户协议》和《隐私政策》
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    backgroundColor: colors.primary,
    paddingTop: 100,
    paddingBottom: 50,
    alignItems: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#FFF",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },
  form: {
    flex: 1,
    padding: 24,
    marginTop: -30,
  },
  label: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.textPrimary,
  },
  codeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  codeInput: {
    flex: 1,
    marginRight: 12,
  },
  sendCodeBtn: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minWidth: 100,
    alignItems: "center",
  },
  sendCodeBtnDisabled: {
    opacity: 0.6,
  },
  sendCodeText: {
    color: "#FFF",
    fontSize: 13,
    fontWeight: "500",
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 28,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  loginLink: {
    alignItems: "center",
    marginTop: 20,
  },
  loginText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  loginHighlight: {
    color: colors.primary,
    fontWeight: "500",
  },
  footer: {
    padding: 24,
    alignItems: "center",
  },
  footerText: {
    fontSize: 12,
    color: colors.textHint,
  },
});
