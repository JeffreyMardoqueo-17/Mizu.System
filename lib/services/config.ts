import { apiClient } from '../api/client';
import type { TenantConfigDto } from '../types/auth';

class ConfigService {
  async getByTenantId(tenantId: string): Promise<TenantConfigDto> {
    return await apiClient.get<TenantConfigDto>(`/config/${tenantId}`);
  }
}

export const configService = new ConfigService();
