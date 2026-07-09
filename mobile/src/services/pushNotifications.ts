import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { api } from "./api";

// 本地通知默认行为：横幅 + 声音
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

let lastRegisteredToken: string | null = null;

/**
 * 注册设备推送 Token 到后端
 * - 在 Expo Go iOS / development build 中返回 Expo Push Token（平台 expo）
 * - 在 Expo Go Android 中（SDK 53+）远程推送已移除，仅返回 null 并打印提示
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (!Device.isDevice) {
    console.warn("[Push] 模拟器/浏览器不支持真实推送 Token，跳过注册");
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.warn("[Push] 用户未授予通知权限");
    return null;
  }

  // Expo Go Android 从 SDK 53 起不再支持远程推送 Token
  // 开发测试请使用 EAS development build
  if (
    Platform.OS === "android" &&
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  ) {
    console.warn(
      "[Push] Expo Go Android 从 SDK 53 起已移除远程推送。请使用 development build（EAS Build 本地开发包）测试推送功能。"
    );
    return null;
  }

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: Constants.expoConfig?.extra?.easProjectId as string | undefined,
    });
    const token = tokenData.data;

    const platform = "expo";

    if (token && token !== lastRegisteredToken) {
      await api.registerDeviceToken(token, platform);
      lastRegisteredToken = token;
      console.log("[Push] 设备 Token 已注册:", token.substring(0, 24) + "...");
    }

    return token;
  } catch (error) {
    console.error("[Push] 获取/注册推送 Token 失败:", error);
    return null;
  }
}

/**
 * 移除已保存的注册 Token 记录，用于登出后重新获取
 */
export function clearRegisteredPushToken() {
  lastRegisteredToken = null;
}

/**
 * 监听推送 Token 变化（iOS 在重新授权等场景会变化）
 */
export function addPushTokenListener(callback: (token: string) => void) {
  return Notifications.addPushTokenListener((token) => {
    callback(token.data);
  });
}

/**
 * 监听收到通知事件
 */
export function addNotificationReceivedListener(
  callback: (event: Notifications.Notification) => void
) {
  return Notifications.addNotificationReceivedListener(callback);
}

/**
 * 监听点击通知事件
 */
export function addNotificationResponseReceivedListener(
  callback: (event: Notifications.NotificationResponse) => void
) {
  return Notifications.addNotificationResponseReceivedListener(callback);
}
