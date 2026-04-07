import { apiClient } from "../api/client";
import type {
  MeterAssignResponseDto,
  MeterListResponseDto,
  MeterNextNumberResponseDto,
  MeterRuleConflictReportDto,
  MeterStatusResponseDto,
} from "../types/meters";

class MetersService {
  async listByUsuario(usuarioId: string): Promise<MeterListResponseDto> {
    return apiClient.get<MeterListResponseDto>(`/meters?usuarioId=${encodeURIComponent(usuarioId)}`);
  }

  async getNextNumber(usuarioId: string): Promise<MeterNextNumberResponseDto> {
    return apiClient.get<MeterNextNumberResponseDto>(`/meters/next-number?usuarioId=${encodeURIComponent(usuarioId)}`);
  }

  async assign(usuarioId: string): Promise<MeterAssignResponseDto> {
    return apiClient.post<MeterAssignResponseDto>("/meters", { usuarioId });
  }

  async updateStatus(meterId: string, activo: boolean): Promise<MeterStatusResponseDto> {
    return apiClient.patch<MeterStatusResponseDto>(`/meters/${encodeURIComponent(meterId)}/status`, { activo });
  }

  async getActiveConflicts(): Promise<MeterRuleConflictReportDto> {
    return apiClient.get<MeterRuleConflictReportDto>("/meters/active-conflicts");
  }
}

export const metersService = new MetersService();
