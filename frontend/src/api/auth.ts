import request from './request';
import type {
  AuthResult,
  LoginParams,
  RegisterParams,
  UpdateProfileParams,
  User,
} from '@/types';

export const authApi = {
  register(data: RegisterParams) {
    return request<AuthResult>({ method: 'POST', url: '/auth/register', data });
  },

  login(data: LoginParams) {
    return request<AuthResult>({ method: 'POST', url: '/auth/login', data });
  },

  logout() {
    return request<null>({ method: 'POST', url: '/auth/logout' });
  },

  getProfile() {
    return request<User>({ method: 'GET', url: '/auth/profile' });
  },

  updateProfile(data: UpdateProfileParams) {
    return request<User>({ method: 'PUT', url: '/auth/profile', data });
  },
};
