import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import ScreenHeader from "../../components/ScreenHeader";

const RISK_QUESTIONS = [
  { id: 0, question: "您的年龄范围是？", options: ["<18岁", "18-30岁", "31-50岁", "51-65岁", ">65岁"] },
  { id: 1, question: "您的投资经验有多少年？", options: ["无", "1-3年", "3-5年", "5-10年", ">10年"] },
  { id: 2, question: "您的投资目的是？", options: ["资产保值", "稳健增长", "平衡收益", "资本增值", "高风险高收益"] },
  { id: 3, question: "您的可投资资产占净资产比例？", options: ["<10%", "10-30%", "30-50%", "50-70%", ">70%"] },
  { id: 4, question: "您能承受的最大亏损比例是？", options: ["不能亏损", "<5%", "5-10%", "10-30%", ">30%"] },
  { id: 5, question: "如果投资亏损10%，您会？", options: ["立即卖出", "考虑卖出", "继续持有", "逢低加仓", "大幅加仓"] },
  { id: 6, question: "您更倾向于哪种投资？", options: ["银行存款", "债券基金", "混合基金", "股票基金", "个股/期货"] },
  { id: 7, question: "您的收入稳定性如何？", options: ["不稳定", "较不稳定", "一般", "较稳定", "非常稳定"] },
  { id: 8, question: "您对投资知识的了解程度？", options: ["完全不懂", "了解一点", "一般了解", "比较了解", "非常专业"] },
  { id: 9, question: "您的投资期限偏好是？", options: ["<1年", "1-3年", "3-5年", "5-10年", ">10年"] },
];

const RISK_LEVEL_INFO = {
  conservative: { name: "保守型", color: "#2196F3", desc: "风险承受能力极低，建议投资低风险产品" },
  stable: { name: "稳健型", color: "#4CAF50", desc: "风险承受能力较低，建议投资中低风险产品" },
  balanced: { name: "平衡型", color: "#FF9800", desc: "风险承受能力中等，建议投资中等风险产品" },
  aggressive: { name: "进取型", color: "#FF5722", desc: "风险承受能力较高，可适当投资高风险产品" },
  radical: { name: "激进型", color: "#F44336", desc: "风险承受能力极高，可投资高风险高收益产品" },
};

export default function RiskAssessmentScreen({ navigation }: any) {
  const [answers, setAnswers] = useState<number[]>(new Array(10).fill(-1));
  const [submitting, setSubmitting] = useState(false);

  const handleSelect = (questionId: number, optionIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[questionId] = optionIndex;
    setAnswers(newAnswers);
  };

  const handleSubmit = async () => {
    if (answers.some((a) => a === -1)) {
      Alert.alert("提示", "请回答全部10个问题");
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.client.post("/user/risk-assessment", {
        answers: answers.map((a) => a + 1), // 转换为1-5分
      });
      const { risk_level, score, description } = response.data;

      Alert.alert(
        "测评结果",
        `您的风险等级：${RISK_LEVEL_INFO[risk_level]?.name || risk_level}\n得分：${score}\n\n${description}`,
        [{ text: "确定", onPress: () => navigation.goBack() }]
      );
    } catch (error: any) {
      Alert.alert("错误", error.response?.data?.detail || "提交失败");
    } finally {
      setSubmitting(false);
    }
  };

  const allAnswered = answers.every((a) => a !== -1);

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="风险测评"
        subtitle="请回答以下10个问题，评估您的风险承受能力"
        onBack={() => navigation.goBack()}
      />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {RISK_QUESTIONS.map((q) => (
          <View key={q.id} style={styles.questionCard}>
            <Text style={styles.questionText}>
              {q.id + 1}. {q.question}
            </Text>
            {q.options.map((option, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.optionButton,
                  answers[q.id] === index && styles.optionButtonSelected,
                ]}
                onPress={() => handleSelect(q.id, index)}
              >
                <View
                  style={[
                    styles.radioButton,
                    answers[q.id] === index && styles.radioButtonSelected,
                  ]}
                />
                <Text
                  style={[
                    styles.optionText,
                    answers[q.id] === index && styles.optionTextSelected,
                  ]}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}

        <TouchableOpacity
          style={[
            styles.submitButton,
            (!allAnswered || submitting) && styles.submitButtonDisabled,
          ]}
          onPress={handleSubmit}
          disabled={!allAnswered || submitting}
        >
          {submitting ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitButtonText}>提交测评</Text>
          )}
        </TouchableOpacity>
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
  questionCard: {
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  questionText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
    marginBottom: 12,
  },
  optionButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: 10,
    marginBottom: 8,
    borderRadius: 8,
    backgroundColor: "#F5F6FA",
  },
  optionButtonSelected: {
    backgroundColor: `${colors.primary}15`,
  },
  radioButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#CCC",
    marginRight: 10,
  },
  radioButtonSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  optionText: {
    fontSize: 14,
    color: "#666",
    flex: 1,
  },
  optionTextSelected: {
    color: colors.primary,
    fontWeight: "600",
  },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    marginTop: 20,
    marginBottom: 40,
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
