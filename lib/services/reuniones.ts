import { apiClient } from "../api/client";
import type {
  CreateReunionRequestDto,
  FinalizeReunionRequestDto,
  ReunionDetailDto,
  ReunionListItemDto,
  UpdateReunionAcuerdosRequestDto,
  UpdateReunionAsistenciaRequestDto,
  UpdateReunionRequestDto,
} from "../types/reuniones";

class ReunionesService {
  async list(): Promise<ReunionListItemDto[]> {
    return apiClient.get<ReunionListItemDto[]>("/reuniones");
  }

  async getById(reunionId: string): Promise<ReunionDetailDto> {
    return apiClient.get<ReunionDetailDto>(`/reuniones/${reunionId}`);
  }

  async create(data: CreateReunionRequestDto): Promise<ReunionDetailDto> {
    return apiClient.post<ReunionDetailDto>("/reuniones", data);
  }

  async update(reunionId: string, data: UpdateReunionRequestDto): Promise<ReunionDetailDto> {
    return apiClient.put<ReunionDetailDto>(`/reuniones/${reunionId}`, data);
  }

  async start(reunionId: string): Promise<ReunionDetailDto> {
    return apiClient.post<ReunionDetailDto>(`/reuniones/${reunionId}/start`);
  }

  async updateAttendance(reunionId: string, data: UpdateReunionAsistenciaRequestDto): Promise<ReunionDetailDto> {
    return apiClient.put<ReunionDetailDto>(`/reuniones/${reunionId}/attendance`, data);
  }

  async updateAcuerdos(reunionId: string, data: UpdateReunionAcuerdosRequestDto): Promise<ReunionDetailDto> {
    return apiClient.put<ReunionDetailDto>(`/reuniones/${reunionId}/acuerdos`, data);
  }

  async finalize(reunionId: string, data: FinalizeReunionRequestDto): Promise<ReunionDetailDto> {
    return apiClient.post<ReunionDetailDto>(`/reuniones/${reunionId}/finalize`, data);
  }
}

export const reunionesService = new ReunionesService();