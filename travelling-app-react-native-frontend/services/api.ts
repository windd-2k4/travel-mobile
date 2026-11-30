import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';
import { router } from 'expo-router';

// Configure with EXPO_PUBLIC_API_URL so each environment can use its own backend.
// Examples: http://localhost:3000/v1 (web/iOS), http://10.0.2.2:3000/v1 (Android emulator).
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/v1';

// Tạo instance axios
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

let refreshPromise: Promise<string | null> | null = null;

const refreshAccessToken = async (): Promise<string | null> => {
  const refreshToken = await AsyncStorage.getItem('refreshToken');
  if (!refreshToken) return null;

  const response = await axios.post(`${API_BASE_URL}/auth/refresh-tokens`, {
    refreshToken,
  });
  const { access, refresh } = response.data.tokens || response.data;

  if (!access?.token) return null;

  await AsyncStorage.setItem('accessToken', access.token);
  if (refresh?.token) {
    await AsyncStorage.setItem('refreshToken', refresh.token);
  }
  return access.token;
};

const isAuthenticationRequest = (url?: string): boolean => {
  if (!url) return false;
  return [
    '/auth/login',
    '/auth/register',
    '/auth/refresh-tokens',
    '/auth/logout',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/auth/verify-email',
  ].some((endpoint) => url.includes(endpoint));
};

const clearSessionAndRedirect = async () => {
  await AsyncStorage.multiRemove(['accessToken', 'refreshToken', 'user']);
  Alert.alert(
    'Phiên đăng nhập hết hạn',
    'Vui lòng đăng nhập lại để tiếp tục sử dụng.',
    [
      {
        text: 'Bỏ qua',
        style: 'cancel',
        onPress: () => router.replace('/'),
      },
      {
        text: 'Đăng nhập',
        onPress: () => router.replace('/login'),
      },
    ]
  );
};

// Interceptor để thêm token vào header
api.interceptors.request.use(
  async (config) => {
    // Lấy token từ AsyncStorage và thêm vào header
    const token = await AsyncStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor để xử lý response và 401 errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (typeof error.config & { _retry?: boolean }) | undefined;
    const isUnauthorized = error.response?.status === 401;

    if (isUnauthorized && originalRequest && !originalRequest._retry && !isAuthenticationRequest(originalRequest.url)) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = refreshAccessToken().finally(() => {
            refreshPromise = null;
          });
        }
        const accessToken = await refreshPromise;
        if (accessToken) {
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        console.error('Unable to refresh access token:', refreshError);
      }

      await clearSessionAndRedirect();
    }

    return Promise.reject(error);
  }
);

export default api;
