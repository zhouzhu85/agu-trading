import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Switch,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import ScreenHeader from "../../components/ScreenHeader";

export default function BrokerBindingScreen({ navigation }: any) {
  const [brokerType, setBrokerType] = useState("simulated");
  const [brokerAccount, setBrokerAccount] = useState("");
  const [brokerPassword, setBrokerPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleBind = async () => {
    if (brokerType === "qmt" && !brokerAccount.trim()) {
      Alert.alert("提示", "请输入券商账户");
      return;
    }

    setLoading(true);
    try {
      await api.client.post("/user/broker-binding", {
        broker_account: brokerAccount,
        broker_type: brokerType,
        broker_password: brokerPassword,
      });
      Alert.alert("成功", "券商账户绑定成功", [
        { text: "确定", onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      Alert.alert("错误", error.response?.data?.detail || "绑定失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="券商绑定"
        subtitle="配置QMT量化交易接口"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>交易模式</Text>
          <View style={styles.pickerContainer}>
            <Picker
              selectedValue={brokerType}
              onValueChange={(value) => setBrokerType(value)}
              style={styles.picker}
            >
              <Picker.Item label="模拟交易（开发测试）" value="simulated" />
              <Picker.Item label="实盘交易（QMT）" value="qmt" />
            </Picker>
          </View>
        </View>

        {brokerType === "qmt" && (
          <>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>QMT账户</Text>
              <TextInput
                style={styles.input}
                placeholder="请输入QMT账户"
                value={brokerAccount}
                onChangeText={setBrokerAccount}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>QMT密码</Text>
              <TextInput
                style={styles.input}
                placeholder="请输入QMT密码"
                value={brokerPassword}
                onChangeText={setBrokerPassword}
                secureTextEntry
              />
            </View>

            <View style={styles.notice}>
              <Text style={styles.noticeText}>
                ⚠️ 实盘交易需先安装并配置QMT客户端
              </Text>
              <Text style={styles.noticeText}>
                请确保QMT客户端已登录并连接交易服务器
              </Text>
            </View>
          </>
        )}

        {brokerType === "simulated" && (
          <View style={styles.notice}>
            <Text style={styles.noticeText}>
              📝 模拟交易模式：使用虚拟资金进行交易，不产生实际收益或亏损
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.submitButton, loading && styles.submitButtonDisabled]}
          onPress={handleBind}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>绑定并测试连接</Text>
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
  pickerContainer: {
    backgroundColor: "#FFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    overflow: "hidden",
  },
  picker: {
    height: 50,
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
    marginBottom: 4,
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
    marginTop: 20,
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
