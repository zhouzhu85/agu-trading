import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE_URL } from "../config";

// API 基础配置
class ApiService {
  // 响应拦截器已将返回值统一解包为 response.data，故此处以 any 暴露业务数据。
  client: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      // 行情接口首拉 akshare 较慢（可达 10~40s），放宽超时避免被中断
      timeout: 30000,
      headers: {
        "Content-Type": "application/json",
      },
    });

    // 请求拦截器 - 添加 Token
    this.client.interceptors.request.use(
      async (config: AxiosRequestConfig) => {
        if (!this.token) {
          this.token = await AsyncStorage.getItem("auth_token");
        }
        if (this.token && config.headers) {
          config.headers.Authorization = `Bearer ${this.token}`;
        }
        return config;
      },
      (error: AxiosError) => Promise.reject(error)
    );

    // 响应拦截器 - 处理错误
    this.client.interceptors.response.use(
      (response: AxiosResponse) => response.data,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Token 过期，清除本地存储
          this.clearToken();
        }
        return Promise.reject(error);
      }
    );
  }


  async setToken(token: string) {
    this.token = token;
    await AsyncStorage.setItem("auth_token", token);
  }

  async clearToken() {
    this.token = null;
    await AsyncStorage.removeItem("auth_token");
  }

  // 认证相关
  async sendEmailCode(email: string) {
    return this.client.post("/auth/email/send", { email });
  }

  async verifyEmailCode(email: string, code: string) {
    return this.client.post("/auth/email/verify", { email, code });
  }

  async register(email: string, password: string, code: string) {
    return this.client.post("/auth/register", { email, password, code });
  }

  async login(email: string, password: string, code: string) {
    return this.client.post("/auth/login", { email, password, code });
  }

  async getMe() {
    return this.client.get("/auth/me");
  }

  // 用户设置
  async getRiskSettings() {
    return this.client.get("/user/risk-settings");
  }

  async updateRiskSettings(data: any) {
    return this.client.put("/user/risk-settings", data);
  }

  async getNotificationSettings() {
    return this.client.get("/user/notification-settings");
  }

  async updateNotificationSettings(data: any) {
    return this.client.put("/user/notification-settings", data);
  }

  async registerDeviceToken(deviceToken: string, platform: string) {
    return this.client.post("/notification/register-device", {
      device_token: deviceToken,
      platform,
    });
  }

  // 策略相关
  async createStrategy(data: any) {
    return this.client.post("/strategy", data);
  }

  async getStrategies(status?: string) {
    return this.client.get("/strategy", { params: { status } });
  }

  async getStrategy(id: string) {
    return this.client.get(`/strategy/${id}`);
  }

  async updateStrategy(id: string, data: any) {
    return this.client.put(`/strategy/${id}`, data);
  }

  async deleteStrategy(id: string) {
    return this.client.delete(`/strategy/${id}`);
  }

  // 行情相关
  async searchEtf(keyword: string) {
    return this.client.get("/market/search", { params: { keyword } });
  }

  async getRealtimeData(code: string) {
    return this.client.get(`/market/realtime/${code}`);
  }

  async getKlineData(code: string, period = "daily", count = 250) {
    return this.client.get(`/market/kline/${code}`, {
      params: { period, count },
    });
  }

  async getHotEtf() {
    return this.client.get("/market/hot");
  }

  // 交易相关
  async buy(strategyId: string, etfCode: string, amount: number) {
    return this.client.post("/trade/buy", null, {
      params: { strategy_id: strategyId, etf_code: etfCode, amount },
    });
  }

  async sell(positionId: string, sellPrice: number, sellShares?: number) {
    return this.client.post("/trade/sell", null, {
      params: {
        position_id: positionId,
        sell_price: sellPrice,
        sell_shares: sellShares,
      },
    });
  }

  async getOrders(status?: string, limit = 50) {
    return this.client.get("/trade/orders", {
      params: { status, limit },
    });
  }

  async getOrderDetail(orderId: string) {
    return this.client.get(`/trade/orders/${orderId}`);
  }

  async getPositions() {
    return this.client.get("/trade/positions");
  }

  async getPortfolio() {
    return this.client.get("/trade/portfolio");
  }

  // 通用请求方法
  async get(url: string) {
    return this.client.get(url);
  }

  async post(url: string, data?: any) {
    return this.client.post(url, data);
  }
}

export const api = new ApiService();
