import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  Switch,
  Dimensions,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  StatusBar as RNStatusBar,
  PanResponder,
} from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const MA_PERIODS = [5, 10, 20, 60, 120, 250];
const RECOMMENDED_ETFS = [
  { code: "510300", name: "沪深300ETF" },
  { code: "510500", name: "中证500ETF" },
  { code: "159915", name: "创业板ETF" },
  { code: "512100", name: "纳斯达克100ETF" },
  { code: "513100", name: "纳指ETF" },
  { code: "518880", name: "黄金ETF" },
];
const QUICK_AMOUNTS = ["500", "1000", "2000", "5000"];

interface ETF {
  code: string;
  name: string;
}

interface CreateStrategyScreenProps {
  onBack?: () => void;
  navigation?: any;
}

export default function CreateStrategyScreen({ onBack, navigation, route }: any) {
  const isEditing = !!route?.params?.strategyId;
  const [etfCode, setEtfCode] = useState("");
  const [etfName, setEtfName] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [searchResults, setSearchResults] = useState<ETF[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [maPeriod, setMaPeriod] = useState(20);
  const [lowThreshold, setLowThreshold] = useState(-5);
  const [deepThreshold, setDeepThreshold] = useState(-15);
  const [buyAmount, setBuyAmount] = useState("1000");
  const [deepMultiplierEnabled, setDeepMultiplierEnabled] = useState(true);
  const [deepMultiplier, setDeepMultiplier] = useState("2");
  const [dailyMax, setDailyMax] = useState("3");
  const [totalLimit, setTotalLimit] = useState("50000");
  const [loading, setLoading] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const searchTimer = useRef<NodeJS.Timeout | null>(null);

  // 编辑模式：加载已有策略并预填
  useEffect(() => {
    const sid = route?.params?.strategyId;
    if (!sid) return;
    api
      .getStrategy(sid)
      .then((data: any) => {
        setEtfCode(data.etf_code);
        setEtfName(data.etf_name);
        setMaPeriod(data.ma_period);
        setLowThreshold(data.low_threshold);
        setDeepThreshold(data.deep_threshold);
        setBuyAmount(String(data.buy_amount));
        setDeepMultiplierEnabled(data.deep_multiplier > 1);
        setDeepMultiplier(String(data.deep_multiplier));
        setDailyMax(String(data.daily_max));
        setTotalLimit(String(data.total_limit));
      })
      .catch(() => {});
  }, []);

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (navigation) {
      navigation.goBack();
    }
  };

  const handleSearch = async (keyword: string) => {
    setSearchKeyword(keyword);
    if (searchTimer.current) {
      clearTimeout(searchTimer.current);
    }
    if (!keyword.trim()) {
      setSearchResults([]);
      return;
    }
    searchTimer.current = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const data = await api.searchEtf(keyword.trim());
        const mapped = (data || []).map((item: any) => ({
          code: item.code,
          name: item.name,
        }));
        setSearchResults(mapped.slice(0, 8));
      } catch (error) {
        console.error("搜索ETF失败", error);
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 400);
  };

  const selectEtf = (etf: ETF) => {
    setEtfCode(etf.code);
    setEtfName(etf.name);
    setSearchKeyword(`${etf.code} ${etf.name}`);
    setSearchResults([]);
  };

  const clearEtf = () => {
    setEtfCode("");
    setEtfName("");
    setSearchKeyword("");
    setSearchResults([]);
  };

  const validate = (): boolean => {
    if (!etfCode || !etfName) {
      Alert.alert("提示", "请选择ETF");
      return false;
    }
    if (lowThreshold >= 0 || deepThreshold >= 0) {
      Alert.alert("提示", "阈值应为负数");
      return false;
    }
    if (lowThreshold <= deepThreshold) {
      Alert.alert("提示", "低位阈值应大于深度低位阈值");
      return false;
    }
    const amount = parseFloat(buyAmount);
    if (isNaN(amount) || amount < 100) {
      Alert.alert("提示", "单次买入金额至少为100元");
      return false;
    }
    const multiplier = parseFloat(deepMultiplier);
    if (deepMultiplierEnabled && (isNaN(multiplier) || multiplier < 1 || multiplier > 5)) {
      Alert.alert("提示", "深度低位加倍倍数应在1-5倍之间");
      return false;
    }
    const daily = parseInt(dailyMax);
    if (isNaN(daily) || daily < 1 || daily > 10) {
      Alert.alert("提示", "每日最大买入次数应在1-10次之间");
      return false;
    }
    const total = parseFloat(totalLimit);
    if (isNaN(total) || total < 1000) {
      Alert.alert("提示", "策略总资金上限至少为1000元");
      return false;
    }
    if (total < amount) {
      Alert.alert("提示", "策略总资金上限应不小于单次买入金额");
      return false;
    }
    return true;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    setConfirmVisible(true);
  };

  const confirmCreate = async () => {
    setConfirmVisible(false);
    setLoading(true);
    const payload = {
      etf_code: etfCode,
      etf_name: etfName,
      ma_period: maPeriod,
      low_threshold: lowThreshold,
      deep_threshold: deepThreshold,
      buy_amount: parseFloat(buyAmount),
      deep_multiplier: deepMultiplierEnabled ? parseFloat(deepMultiplier) : 1,
      daily_max: parseInt(dailyMax),
      total_limit: parseFloat(totalLimit),
    };
    try {
      if (isEditing) {
        await api.updateStrategy(route.params.strategyId, payload);
        Alert.alert("成功", "策略更新成功", [
          { text: "确定", onPress: handleBack },
        ]);
      } else {
        await api.createStrategy(payload);
        Alert.alert("成功", "策略创建成功", [
          { text: "确定", onPress: handleBack },
        ]);
      }
    } catch (error: any) {
      Alert.alert("错误", error.message || (isEditing ? "更新失败" : "创建失败"));
    } finally {
      setLoading(false);
    }
  };

  const renderSlider = (
    label: string,
    value: number,
    onChange: (val: number) => void,
    min = -30,
    max = -1
  ) => {
    const sliderRef = useRef<View>(null);
    const percentage = (value - min) / (max - min);

    const updateFromTouch = (pageX: number) => {
      sliderRef.current?.measure((x, y, width, height, sliderPageX, pageY) => {
        const relativeX = pageX - sliderPageX;
        const ratio = Math.min(1, Math.max(0, relativeX / width));
        const newValue = min + ratio * (max - min);
        onChange(Math.round(newValue));
      });
    };

    const panResponder = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          updateFromTouch(evt.nativeEvent.pageX);
        },
        onPanResponderMove: (evt) => {
          updateFromTouch(evt.nativeEvent.pageX);
        },
      })
    ).current;

    return (
      <View style={styles.sliderRow}>
        <Text style={styles.sliderValue}>{value}%</Text>
        <View style={styles.sliderContainer}>
          <View
            ref={sliderRef}
            style={styles.sliderTrack}
            {...panResponder.panHandlers}
          >
            <View
              style={[
                styles.sliderFill,
                { width: `${percentage * 100}%` },
              ]}
            />
            <View style={styles.sliderMarks}>
              {[-30, -20, -10, -1].map((mark) => {
                const markPercent = (mark - min) / (max - min);
                return (
                  <View
                    key={mark}
                    style={[
                      styles.sliderMark,
                      { left: `${markPercent * 100}%` },
                    ]}
                  />
                );
              })}
            </View>
            <View
              style={[
                styles.sliderThumb,
                { left: `${percentage * 100}%` },
              ]}
            />
          </View>
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabel}>-30%</Text>
            <Text style={styles.sliderLabel}>-1%</Text>
          </View>
        </View>
        <View style={styles.sliderInputRow}>
          <Text style={styles.sliderInputLabel}>精确值</Text>
          <TextInput
            style={styles.sliderInput}
            value={String(value)}
            onChangeText={(text) => {
              const num = parseFloat(text);
              if (!isNaN(num)) {
                onChange(Math.min(max, Math.max(min, num)));
              } else if (text === "-" || text === "") {
                onChange(min);
              }
            }}
            keyboardType="numeric"
            maxLength={5}
          />
          <Text style={styles.sliderInputUnit}>%</Text>
        </View>
      </View>
    );
  };

  const selectedEtf = etfCode
    ? RECOMMENDED_ETFS.find((e) => e.code === etfCode) || { code: etfCode, name: etfName }
    : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* 顶部导航 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Text style={styles.backIcon}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{isEditing ? "编辑策略" : "创建策略"}</Text>
          <View style={styles.headerRight} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* ETF 选择 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>选择 ETF</Text>
            {isEditing && (
              <Text style={styles.sectionDesc}>ETF 不可修改，仅可调整策略参数</Text>
            )}
            {!isEditing && (
              <>
                <View style={styles.searchBox}>
                  <Text style={styles.searchIcon}>🔍</Text>
                  <TextInput
                    style={styles.searchInput}
                    placeholder="搜索ETF代码或名称"
                    value={searchKeyword}
                    onChangeText={handleSearch}
                    onFocus={() => {
                      if (!searchKeyword && selectedEtf) {
                        setSearchKeyword(`${selectedEtf.code} ${selectedEtf.name}`);
                      }
                    }}
                  />
                  {searchKeyword.length > 0 && (
                    <TouchableOpacity onPress={clearEtf}>
                      <Text style={styles.clearIcon}>✕</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {searchLoading && (
                  <ActivityIndicator color={colors.primary} style={styles.searchLoader} />
                )}

                {searchResults.length > 0 && (
                  <View style={styles.searchResults}>
                    {searchResults.map((etf) => (
                      <TouchableOpacity
                        key={etf.code}
                        style={styles.searchResultItem}
                        onPress={() => selectEtf(etf)}
                      >
                        <Text style={styles.searchResultCode}>{etf.code}</Text>
                        <Text style={styles.searchResultName}>{etf.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <Text style={styles.recommendLabel}>推荐 ETF</Text>
                <View style={styles.chipGroup}>
                  {RECOMMENDED_ETFS.map((etf) => (
                    <TouchableOpacity
                      key={etf.code}
                      style={[
                        styles.chip,
                        etfCode === etf.code && styles.chipActive,
                      ]}
                      onPress={() => selectEtf(etf)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          etfCode === etf.code && styles.chipTextActive,
                        ]}
                      >
                        {etf.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            {selectedEtf ? (
              <View style={styles.selectedEtf}>
                <Text style={styles.selectedEtfCode}>{selectedEtf.code}</Text>
                <Text style={styles.selectedEtfName}>{selectedEtf.name}</Text>
              </View>
            ) : null}
          </View>

          {/* 均线周期 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>均线周期</Text>
            <View style={styles.maGroup}>
              {MA_PERIODS.map((p) => (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.maButton,
                    maPeriod === p && styles.maButtonActive,
                  ]}
                  onPress={() => setMaPeriod(p)}
                >
                  <Text
                    style={[
                      styles.maButtonText,
                      maPeriod === p && styles.maButtonTextActive,
                    ]}
                  >
                    MA{p}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 低位阈值 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>低位阈值</Text>
            <Text style={styles.sectionDesc}>
              当价格低于均线达到该百分比时触发买入
            </Text>
            {renderSlider("低位阈值", lowThreshold, setLowThreshold)}
          </View>

          {/* 深度低位阈值 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>深度低位阈值</Text>
            <Text style={styles.sectionDesc}>
              当价格低于均线达到该百分比时触发深度买入
            </Text>
            {renderSlider("深度低位阈值", deepThreshold, setDeepThreshold)}
          </View>

          {/* 买入金额 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>单次买入金额</Text>
            <View style={styles.amountInputBox}>
              <Text style={styles.amountSymbol}>¥</Text>
              <TextInput
                style={styles.amountInput}
                value={buyAmount}
                onChangeText={setBuyAmount}
                keyboardType="numeric"
                placeholder="请输入金额"
              />
            </View>
            <View style={styles.chipGroup}>
              {QUICK_AMOUNTS.map((amt) => (
                <TouchableOpacity
                  key={amt}
                  style={[
                    styles.chip,
                    buyAmount === amt && styles.chipActive,
                  ]}
                  onPress={() => setBuyAmount(amt)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      buyAmount === amt && styles.chipTextActive,
                    ]}
                  >
                    {amt}元
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* 深度低位加倍 */}
          <View style={styles.section}>
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.sectionTitle}>深度低位加倍</Text>
                <Text style={styles.sectionDesc}>
                  触发深度低位时买入金额按倍数增加
                </Text>
              </View>
              <Switch
                value={deepMultiplierEnabled}
                onValueChange={setDeepMultiplierEnabled}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFF"
              />
            </View>
            {deepMultiplierEnabled && (
              <View style={styles.multiplierRow}>
                <Text style={styles.multiplierLabel}>加倍倍数</Text>
                <TextInput
                  style={styles.multiplierInput}
                  value={deepMultiplier}
                  onChangeText={setDeepMultiplier}
                  keyboardType="numeric"
                  maxLength={3}
                />
                <Text style={styles.multiplierUnit}>倍</Text>
              </View>
            )}
          </View>

          {/* 其他参数 */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>每日最大买入次数</Text>
            <TextInput
              style={styles.input}
              value={dailyMax}
              onChangeText={setDailyMax}
              keyboardType="numeric"
              placeholder="例如：3"
            />

            <Text style={[styles.sectionTitle, { marginTop: 16 }]}>
              策略总资金上限
            </Text>
            <View style={styles.amountInputBox}>
              <Text style={styles.amountSymbol}>¥</Text>
              <TextInput
                style={styles.amountInput}
                value={totalLimit}
                onChangeText={setTotalLimit}
                keyboardType="numeric"
                placeholder="例如：50000"
              />
            </View>
          </View>

          {/* 策略预览 */}
          <View style={styles.previewSection}>
            <Text style={styles.previewTitle}>策略预览</Text>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>触发条件</Text>
              <Text style={styles.previewValue}>
                价格低于 MA{maPeriod} {Math.abs(lowThreshold)}%
              </Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>深度条件</Text>
              <Text style={styles.previewValue}>
                价格低于 MA{maPeriod} {Math.abs(deepThreshold)}%
              </Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>普通买入</Text>
              <Text style={styles.previewValue}>¥{buyAmount}</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>深度买入</Text>
              <Text style={styles.previewValue}>
                ¥{deepMultiplierEnabled
                  ? (parseFloat(buyAmount || "0") * parseFloat(deepMultiplier || "1")).toFixed(0)
                  : buyAmount}
              </Text>
            </View>
          </View>

          {/* 底部占位 */}
          <View style={styles.bottomSpace} />
        </ScrollView>

        {/* 底部创建按钮 */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.createButton, loading && styles.createButtonDisabled]}
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.9}
          >
            <Text style={styles.createButtonText}>
              {loading ? "创建中..." : "确认创建"}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 确认弹窗 */}
        <Modal
          animationType="slide"
          transparent
          visible={confirmVisible}
          onRequestClose={() => setConfirmVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>确认创建策略？</Text>

              <View style={styles.modalInfo}>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>ETF</Text>
                  <Text style={styles.modalValue}>
                    {selectedEtf?.name} ({selectedEtf?.code})
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>均线周期</Text>
                  <Text style={styles.modalValue}>MA{maPeriod}</Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>低位阈值</Text>
                  <Text style={styles.modalValue}>{lowThreshold}%</Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>深度低位阈值</Text>
                  <Text style={styles.modalValue}>{deepThreshold}%</Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>单次买入</Text>
                  <Text style={styles.modalValue}>¥{buyAmount}</Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>深度加倍</Text>
                  <Text style={styles.modalValue}>
                    {deepMultiplierEnabled ? `${deepMultiplier}倍` : "关闭"}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>日最大次数</Text>
                  <Text style={styles.modalValue}>{dailyMax}次</Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>总资金上限</Text>
                  <Text style={styles.modalValue}>¥{totalLimit}</Text>
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalCancel]}
                  onPress={() => setConfirmVisible(false)}
                >
                  <Text style={styles.modalCancelText}>取消</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.modalConfirm]}
                  onPress={confirmCreate}
                >
                  <Text style={styles.modalConfirmText}>确认创建</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
    paddingTop: Platform.OS === "android" ? RNStatusBar.currentHeight || 0 : 0,
  },
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    height: 56,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
  },
  backIcon: {
    fontSize: 32,
    color: colors.textPrimary,
    lineHeight: 38,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  headerRight: { width: 40 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16 },
  section: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 8,
  },
  sectionDesc: {
    fontSize: 12,
    color: colors.textHint,
    marginBottom: 12,
    lineHeight: 18,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
  },
  clearIcon: {
    fontSize: 14,
    color: colors.textHint,
    padding: 4,
  },
  searchLoader: {
    marginTop: 12,
  },
  searchResults: {
    marginTop: 8,
    backgroundColor: colors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.divider,
    maxHeight: 200,
  },
  searchResultItem: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  searchResultCode: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
    marginRight: 12,
    minWidth: 70,
  },
  searchResultName: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  selectedEtf: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    padding: 12,
    backgroundColor: colors.primary + "10",
    borderRadius: 8,
  },
  selectedEtfCode: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.primary,
    marginRight: 12,
  },
  selectedEtfName: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  recommendLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 16,
    marginBottom: 8,
  },
  chipGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: "#FFF",
  },
  maGroup: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  maButton: {
    flex: 1,
    minWidth: 60,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.background,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  maButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  maButtonText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: "500",
  },
  maButtonTextActive: {
    color: "#FFF",
  },
  sliderRow: {
    marginTop: 4,
  },
  sliderValue: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.primary,
    marginBottom: 12,
  },
  sliderContainer: {
    marginBottom: 12,
  },
  sliderTrack: {
    height: 8,
    backgroundColor: colors.background,
    borderRadius: 4,
    justifyContent: "center",
  },
  sliderFill: {
    height: 8,
    backgroundColor: colors.primary,
    borderRadius: 4,
    position: "absolute",
    left: 0,
  },
  sliderMarks: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
  },
  sliderMark: {
    position: "absolute",
    width: 2,
    height: 8,
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  sliderThumb: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.primary,
    borderWidth: 3,
    borderColor: "#FFF",
    top: -5,
    marginLeft: -9,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
  sliderLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  sliderLabel: {
    fontSize: 11,
    color: colors.textHint,
  },
  sliderInputRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  sliderInputLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginRight: 8,
  },
  sliderInput: {
    width: 70,
    height: 36,
    backgroundColor: colors.background,
    borderRadius: 6,
    textAlign: "center",
    fontSize: 14,
    color: colors.textPrimary,
  },
  sliderInputUnit: {
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 4,
  },
  amountInputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.background,
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 12,
  },
  amountSymbol: {
    fontSize: 16,
    color: colors.textSecondary,
    marginRight: 4,
    fontWeight: "500",
  },
  amountInput: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
  },
  input: {
    backgroundColor: colors.background,
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: colors.textPrimary,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  multiplierRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  multiplierLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    flex: 1,
  },
  multiplierInput: {
    width: 70,
    height: 40,
    backgroundColor: colors.background,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 16,
    color: colors.textPrimary,
  },
  multiplierUnit: {
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 8,
  },
  previewSection: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: 12,
  },
  previewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  previewLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  previewValue: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textPrimary,
  },
  bottomSpace: { height: 80 },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  createButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
  },
  createButtonDisabled: {
    opacity: 0.6,
  },
  createButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 20,
    paddingBottom: 32,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.textPrimary,
    textAlign: "center",
    marginBottom: 16,
  },
  modalInfo: {
    marginBottom: 20,
  },
  modalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  modalLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  modalValue: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textPrimary,
    maxWidth: SCREEN_WIDTH * 0.5,
    textAlign: "right",
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
  },
  modalButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: "center",
  },
  modalCancel: {
    backgroundColor: colors.background,
  },
  modalCancelText: {
    color: colors.textSecondary,
    fontSize: 15,
    fontWeight: "500",
  },
  modalConfirm: {
    backgroundColor: colors.primary,
  },
  modalConfirmText: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "600",
  },
});
