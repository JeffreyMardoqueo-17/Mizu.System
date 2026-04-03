import { apiClient } from '../api/client';
import type {
  LoginDto,
  LoginResponseDto,
  TenantUsuarioRegistroDto,
  RegisterTenantResponse,
  UserInfo
} from '../types/auth';

export const AUTH_STORAGE_EVENT = "mizu-auth-storage-change";

const STORAGE_KEY = "mizu_user_info";

function notifyAuthStorageChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_STORAGE_EVENT));
  }
}

class AuthService {
  async login(credentials: LoginDto): Promise<UserInfo> {
    const response = await apiClient.post<LoginResponseDto>('/auth/login', credentials);

    const userInfo: UserInfo = {
      id: response.usuarioId,
      tenantId: response.tenantId,
      nombre: response.nombre,
      apellido: response.apellido,
      rol: response.rol,
      refreshToken: response.refreshToken,
      mustChangePassword: response.mustChangePassword,
      correo: '',
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userInfo));
      notifyAuthStorageChange();
    }

    return userInfo;
  }

  async changeTemporaryPassword(newPassword: string): Promise<void> {
    await apiClient.post('/auth/change-temporary-password', { newPassword });

    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const userInfo: UserInfo = JSON.parse(stored);
        userInfo.mustChangePassword = false;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(userInfo));
        notifyAuthStorageChange();
      }
    }
  }

  async regenerateTempPassword(usuarioId: string): Promise<{ usuarioId: string; temporaryPassword: string }> {
    return apiClient.post('/auth/regenerate-temp-password', { usuarioId });
  }

  async invalidateBoardSessions(boardId: string): Promise<{ invalidatedUsers: number }> {
    return apiClient.post('/auth/invalidate-board-sessions', { boardId });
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
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const userInfo: UserInfo = JSON.parse(stored);
          await apiClient.post('/auth/logout', { refreshToken: userInfo.refreshToken });
        }
      }
    } catch {
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
        notifyAuthStorageChange();
      }
    }
  }

  checkAuth(): boolean {
    if (typeof window === 'undefined') return false;
    
    const stored = localStorage.getItem(STORAGE_KEY);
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
    
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  }
}

export const authService = new AuthService();
