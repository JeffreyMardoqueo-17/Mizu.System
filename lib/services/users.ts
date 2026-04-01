import { apiClient } from "../api/client";
import type { UsersListResponseDto, UsersQueryParams } from "../types/users";

class UsersService {
  async list(params?: UsersQueryParams): Promise<UsersListResponseDto> {
    const page = params?.page ?? 1;
    const pageSize = params?.pageSize ?? 20;
    const search = (params?.search ?? "").trim();

    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });

    if (search) {
      query.set("search", search);
    }

    return apiClient.get<UsersListResponseDto>(`/usuarios?${query.toString()}`, {
      signal: params?.signal,
    });
  }
}

export const usersService = new UsersService();
