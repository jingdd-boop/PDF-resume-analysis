export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

export interface User {
  id: number;
  email: string;
  nickname: string;
  avatar_url: string | null;
  role: 'user' | 'admin';
  status: number;
  created_at: string;
  updated_at: string;
}

export interface AuthResult {
  user: User;
  token: string;
}

export interface LoginParams {
  email: string;
  password: string;
}

export interface RegisterParams {
  email: string;
  password: string;
  nickname?: string;
}

export interface UpdateProfileParams {
  nickname?: string;
  avatar_url?: string;
}
