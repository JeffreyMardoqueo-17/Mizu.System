import { apiClient } from "../api/client";
import type {
  AdminUserCreateResponseDto,
  AdminUserDetailDto,
  AdminUserPaginatedResponseDto,
  CreateAdminUserRequestDto,
  UpdateAdminUserRequestDto,
} from "../types/users-admin";

class UsersAdminService {
  async list(params: {
    page?: number;
    pageSize?: number;
    dui?: string;
    nombre?: string;
    correo?: string;
    estado?: boolean;
    signal?: AbortSignal;
  }): Promise<AdminUserPaginatedResponseDto> {
    const query = new URLSearchParams();
    query.set("page", String(params.page ?? 1));
    query.set("pageSize", String(params.pageSize ?? 20));

    if (params.dui) query.set("dui", params.dui);
    if (params.nombre) query.set("nombre", params.nombre);
    if (params.correo) query.set("correo", params.correo);
    if (params.estado !== undefined) query.set("estado", String(params.estado));

    return apiClient.get<AdminUserPaginatedResponseDto>(`/users?${query.toString()}`, { signal: params.signal });
  }

  async getById(userId: string): Promise<AdminUserDetailDto> {
    return apiClient.get<AdminUserDetailDto>(`/users/${userId}`);
  }

  async create(data: CreateAdminUserRequestDto): Promise<AdminUserCreateResponseDto> {
    return apiClient.post<AdminUserCreateResponseDto>("/users", data);
  }

  async update(userId: string, data: UpdateAdminUserRequestDto): Promise<AdminUserDetailDto> {
    return apiClient.put<AdminUserDetailDto>(`/users/${userId}`, data);
  }

  async softDelete(userId: string): Promise<void> {
    await apiClient.delete<void>(`/users/${userId}`);
  }
}

export const usersAdminService = new UsersAdminService();
