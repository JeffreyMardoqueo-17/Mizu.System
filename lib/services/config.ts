import { apiClient } from '../api/client';
import type { ApiRequestOptions } from '../types/api';
import type { TenantConfigDto, UpdateTenantConfigDto } from '../types/config';

class ConfigService {
  async getByTenantId(tenantId: string, options?: ApiRequestOptions): Promise<TenantConfigDto> {
    return await apiClient.get<TenantConfigDto>(`/config/${tenantId}`, options);
  }

  async updateByTenantId(
    tenantId: string,
    data: UpdateTenantConfigDto,
    options?: ApiRequestOptions
  ): Promise<TenantConfigDto> {
    return await apiClient.put<TenantConfigDto>(`/config/${tenantId}`, data, options);
  }
}

export const configService = new ConfigService();
