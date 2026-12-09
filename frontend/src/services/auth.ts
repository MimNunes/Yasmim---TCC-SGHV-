import type { AuthResponse, LoginRequest, Usuario } from '../models/auth';
import { api } from './api';

export const authService = {
  login: (dados: LoginRequest) => api.post<AuthResponse>('/Auth/login', dados).then((r) => r.data),

  logout: (refreshToken: string) => api.post('/Auth/logout', { refreshToken }),

  me: () => api.get<Usuario>('/Auth/me').then((r) => r.data),
};
