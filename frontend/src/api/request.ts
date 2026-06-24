import axios, { type AxiosRequestConfig } from 'axios';
import type { ApiResponse } from '@/types';

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  timeout: 15000,
});

instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

instance.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      (error.response?.status === 401 ? '登录已过期，请重新登录' : '网络异常，请稍后重试');

    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(new Error(message));
  }
);

async function request<T>(config: AxiosRequestConfig): Promise<ApiResponse<T>> {
  const response = await instance.request<ApiResponse<T>>(config);
  const res = response.data;

  if (res.code !== 0) {
    throw new Error(res.message || '请求失败');
  }

  return res;
}

export default request;
