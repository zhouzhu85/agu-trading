import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { colors } from "../../theme/colors";
import { api } from "../../services/api";
import { StackNavigationProp } from "@react-navigation/stack";
import ScreenHeader from "../../components/ScreenHeader";

type MarketListScreenProps = {
  navigation: StackNavigationProp<any>;
};

interface ETFItem {
  code: string;
  name: string;
  price: number;
  change_percent: number;
}

export default function MarketListScreen({ navigation }: MarketListScreenProps) {
  const [loading, setLoading] = useState(true);
  const [etfList, setEtfList] = useState<ETFItem[]>([]);
  const [searchKeyword, setSearchKeyword] = useState("");

  const loadList = async (keyword: string) => {
    setLoading(true);
    try {
      // 对接真实行情接口：有搜索词则搜索，否则拉取热门ETF
      const data: any[] = keyword.trim()
        ? await api.searchEtf(keyword.trim())
        : await api.getHotEtf();
      const mapped: ETFItem[] = (data || []).map((item) => ({
        code: item.code,
        name: item.name,
        price: item.current_price ?? 0,
        change_percent: item.change_percent ?? 0,
      }));
      setEtfList(mapped);
    } catch (error) {
      console.error("加载ETF列表失败", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadList("");
  }, []);

  const onSearchChange = (text: string) => {
    setSearchKeyword(text);
    loadList(text);
  };

  const renderETFItem = ({ item }: { item: ETFItem }) => {
    const isRise = item.change_percent > 0;
    const isFall = item.change_percent < 0;

    return (
      <TouchableOpacity
        style={styles.etfItem}
        onPress={() => navigation.navigate("MarketDetail", { etfCode: item.code })}
      >
        <View style={styles.etfInfo}>
          <Text style={styles.etfName}>{item.name}</Text>
          <Text style={styles.etfCode}>{item.code}</Text>
        </View>
        <View style={styles.etfPrice}>
          <Text style={[styles.price, { color: isRise ? colors.rise : isFall ? colors.fall : colors.textPrimary }]}>
            {item.price.toFixed(3)}
          </Text>
          <Text style={[styles.changePercent, { color: isRise ? colors.rise : isFall ? colors.fall : colors.textPrimary }]}>
            {isRise ? "+" : ""}{item.change_percent.toFixed(2)}%
          </Text>
        </View>
      </TouchableOpacity>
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
    <View style={styles.container}>
      <ScreenHeader
        title="行情中心"
        subtitle="A股ETF实时行情"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="搜索ETF代码或名称"
          value={searchKeyword}
          onChangeText={onSearchChange}
        />
      </View>

      <FlatList
        data={etfList}
        renderItem={renderETFItem}
        keyExtractor={(item) => item.code}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>未找到相关ETF</Text>
          </View>
        }
      />
    </View>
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
  searchContainer: {
    padding: 16,
    backgroundColor: "#FFF",
    margin: 16,
    borderRadius: 12,
  },
  searchInput: {
    fontSize: 16,
    color: colors.textPrimary,
  },
  listContainer: {
    padding: 16,
  },
  etfItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FFF",
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  etfInfo: {
    flex: 1,
  },
  etfName: {
    fontSize: 16,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginBottom: 4,
  },
  etfCode: {
    fontSize: 14,
    color: colors.textHint,
  },
  etfPrice: {
    alignItems: "flex-end",
  },
  price: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  changePercent: {
    fontSize: 14,
    fontWeight: "600",
  },
  empty: {
    alignItems: "center",
    padding: 32,
  },
  emptyText: {
    fontSize: 14,
    color: colors.textHint,
  },
});
