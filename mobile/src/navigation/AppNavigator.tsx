import React, { useEffect, useRef } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import { colors } from "../theme/colors";
import { useAuthStore } from "../store/authStore";

import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import HomeScreen from "../screens/home/HomeScreen";
import StrategyListScreen from "../screens/strategy/StrategyListScreen";
import StrategyDetailScreen from "../screens/strategy/StrategyDetailScreen";
import CreateStrategyScreen from "../screens/strategy/CreateStrategyScreen";
import BacktestScreen from "../screens/strategy/BacktestScreen";
import MarketListScreen from "../screens/market/MarketListScreen";
import MarketDetailScreen from "../screens/market/MarketDetailScreen";
import TradeListScreen from "../screens/trade/TradeListScreen";
import TradeDetailScreen from "../screens/trade/TradeDetailScreen";
import PositionScreen from "../screens/position/PositionScreen";
import ProfileScreen from "../screens/profile/ProfileScreen";
import BrokerBindingScreen from "../screens/profile/BrokerBindingScreen";
import RiskAssessmentScreen from "../screens/profile/RiskAssessmentScreen";
import RealNameAuthScreen from "../screens/profile/RealNameAuthScreen";
import NotificationScreen from "../screens/profile/NotificationScreen";
import RiskSettingsScreen from "../screens/profile/RiskSettingsScreen";
import NotificationSettingsScreen from "../screens/profile/NotificationSettingsScreen";
import DocumentScreen from "../screens/profile/DocumentScreen";
import {
  registerForPushNotificationsAsync,
  clearRegisteredPushToken,
} from "../services/pushNotifications";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function tabIcon(name: string) {
  return ({ color, size }: { color: string; size: number }) => (
    <Ionicons name={name as any} size={size} color={color} />
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textHint,
        tabBarStyle: {
          borderTopColor: colors.border,
          backgroundColor: colors.card,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: "首页", tabBarIcon: tabIcon("home") }}
      />
      <Tab.Screen
        name="Strategy"
        component={StrategyListScreen}
        options={{ title: "策略", tabBarIcon: tabIcon("list") }}
      />
      <Tab.Screen
        name="Trade"
        component={TradeListScreen}
        options={{ title: "交易", tabBarIcon: tabIcon("swap-horizontal") }}
      />
      <Tab.Screen
        name="Position"
        component={PositionScreen}
        options={{ title: "持仓", tabBarIcon: tabIcon("pie-chart") }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: "我的", tabBarIcon: tabIcon("person") }}
      />
    </Tab.Navigator>
  );
}

function AppStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Main" component={MainTabs} />
      <Stack.Screen name="StrategyDetail" component={StrategyDetailScreen} />
      <Stack.Screen name="CreateStrategy" component={CreateStrategyScreen} />
      <Stack.Screen name="Backtest" component={BacktestScreen} />
      <Stack.Screen name="MarketList" component={MarketListScreen} />
      <Stack.Screen name="MarketDetail" component={MarketDetailScreen} />
      <Stack.Screen name="TradeDetail" component={TradeDetailScreen} />
      <Stack.Screen name="BrokerBinding" component={BrokerBindingScreen} />
      <Stack.Screen name="RiskAssessment" component={RiskAssessmentScreen} />
      <Stack.Screen name="RealNameAuth" component={RealNameAuthScreen} />
      <Stack.Screen name="RiskSettings" component={RiskSettingsScreen} />
      <Stack.Screen name="Notifications" component={NotificationSettingsScreen} />
      <Stack.Screen name="MessageCenter" component={NotificationScreen} />
      <Stack.Screen name="Document" component={DocumentScreen} />
    </Stack.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const fetchUser = useAuthStore((s) => s.fetchUser);
  const registeredRef = useRef(false);

  useEffect(() => {
    // 恢复登录态：若存在本地 token 则拉取用户信息
    fetchUser();
  }, [fetchUser]);

  useEffect(() => {
    if (isAuthenticated && !registeredRef.current) {
      registeredRef.current = true;
      registerForPushNotificationsAsync().catch(() => {
        // 注册失败不阻塞导航，静默处理
        registeredRef.current = false;
      });
    } else if (!isAuthenticated) {
      clearRegisteredPushToken();
      registeredRef.current = false;
    }
  }, [isAuthenticated]);

  return (
    <NavigationContainer>
      {isAuthenticated ? <AppStack /> : <AuthStack />}
    </NavigationContainer>
  );
}
