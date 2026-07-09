import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import ScreenHeader from "../../components/ScreenHeader";

export default function RealNameAuthScreen({ navigation }: any) {
  const [realName, setRealName] = useState("");
  const [idCard, setIdCard] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!realName.trim()) {
      Alert.alert("提示", "请输入真实姓名");
      return;
    }
    if (idCard.length !== 18) {
      Alert.alert("提示", "请输入正确的18位身份证号");
      return;
    }

    setLoading(true);
    try {
      await api.client.post("/user/real-name-auth", {
        real_name: realName,
        id_card: idCard,
      });
      Alert.alert("成功", "实名认证成功", [
        { text: "确定", onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      Alert.alert("错误", error.response?.data?.detail || "认证失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="实名认证"
        subtitle="请填写真实姓名和身份证号"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>真实姓名</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入真实姓名"
            value={realName}
            onChangeText={setRealName}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>身份证号</Text>
          <TextInput
            style={styles.input}
            placeholder="请输入18位身份证号"
            value={idCard}
            onChangeText={setIdCard}
            maxLength={18}
            autoCapitalize="none"
          />
        </View>

        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            🔒 您的信息已加密，仅用于实名认证
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>提交认证</Text>
          )}
        </TouchableOpacity>
      </View>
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
  form: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    color: "#666",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#FFF",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  notice: {
    backgroundColor: "#FFF3CD",
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  noticeText: {
    fontSize: 14,
    color: "#856404",
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
