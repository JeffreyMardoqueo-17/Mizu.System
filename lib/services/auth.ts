import { apiClient } from '../api/client';
import type {
  LoginDto,
  LoginResponseDto,
  TenantUsuarioRegistroDto,
  RefreshTokenRequestDto,
  RegisterTenantResponse,
  UserInfo
} from '../types/auth';

class AuthService {
  async login(credentials: LoginDto): Promise<UserInfo> {
    const response = await apiClient.post<LoginResponseDto>('/auth/login', credentials);

    const userInfo: UserInfo = {
      id: response.usuarioId,
      tenantId: response.tenantId,
      rol: response.rol,
      refreshToken: response.refreshToken,
      nombre: '',
      correo: '',
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem('mizu_user_info', JSON.stringify(userInfo));
    }

    return userInfo;
  }

  async registerTenant(data: TenantUsuarioRegistroDto): Promise<RegisterTenantResponse> {
    return await apiClient.post<RegisterTenantResponse>('/auth/register-tenant', data);
  }

  async refreshToken(refreshToken: string): Promise<LoginResponseDto> {
    return await apiClient.post<LoginResponseDto>('/auth/refresh-token', { refreshToken });
  }

  async logout(): Promise<void> {
    try {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('mizu_user_info');
        if (stored) {
          const userInfo: UserInfo = JSON.parse(stored);
          await apiClient.post('/auth/logout', { refreshToken: userInfo.refreshToken });
        }
      }
    } catch {
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('mizu_user_info');
      }
    }
  }

  checkAuth(): boolean {
    if (typeof window === 'undefined') return false;
    
    const stored = localStorage.getItem('mizu_user_info');
    if (!stored) return false;
    
    try {
      const userInfo: UserInfo = JSON.parse(stored);
      return !!userInfo.refreshToken;
    } catch {
      return false;
    }
  }

  getUser(): UserInfo | null {
    if (typeof window === 'undefined') return null;
    
    const stored = localStorage.getItem('mizu_user_info');
    if (!stored) return null;
    
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  }
}

export const authService = new AuthService();
