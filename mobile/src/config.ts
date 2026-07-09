import Constants from "expo-constants";

const DEFAULT_API_URL = "http://172.17.8.5:8000/api/v1";

// 优先级：环境变量 > app.json/extra.apiUrl > 默认地址
// 在 EAS Build / Expo 开发服务器中，EXPO_PUBLIC_ 前缀的环境变量会被注入到 JS 运行时
const envUrl = (process.env.EXPO_PUBLIC_API_URL || "") as string;
const extraUrl = (Constants.expoConfig?.extra?.apiUrl || Constants.manifest?.extra?.apiUrl || "") as string;

export const API_BASE_URL = envUrl || extraUrl || DEFAULT_API_URL;

export const APP_CONFIG = {
  apiBaseUrl: API_BASE_URL,
  defaultApiUrl: DEFAULT_API_URL,
};
