import { create } from "zustand";
import { api } from "../services/api";

interface AuthState {
  token: string | null;
  user: any | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  login: (email: string, password: string, code: string) => Promise<void>;
  register: (email: string, password: string, code: string) => Promise<void>;
  logout: () => void;
  fetchUser: () => Promise<void>;
  setToken: (token: string) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isLoading: false,
  isAuthenticated: false,

  login: async (email: string, password: string, code: string) => {
    set({ isLoading: true });
    try {
      const response = await api.login(email, password, code);
      const { access_token, user } = response;
      api.setToken(access_token);
      set({
        token: access_token,
        user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  register: async (email: string, password: string, code: string) => {
    set({ isLoading: true });
    try {
      const response = await api.register(email, password, code);
      const { access_token, user } = response;
      api.setToken(access_token);
      set({
        token: access_token,
        user,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: () => {
    api.clearToken();
    set({
      token: null,
      user: null,
      isAuthenticated: false,
    });
  },

  fetchUser: async () => {
    try {
      const user = await api.getMe();
      set({ user, isAuthenticated: true });
    } catch (error) {
      set({ isAuthenticated: false, token: null, user: null });
    }
  },

  setToken: (token: string) => {
    api.setToken(token);
    set({ token, isAuthenticated: true });
  },
}));
