export interface UserListItemDto {
  id: string;
  tenantId: string;
  nombre: string;
  apellido: string;
  dui: string;
  correo: string;
  telefono: string;
  rol: string;
  fechaCreacion: string;
}

export interface UsersListResponseDto {
  items: UserListItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface UsersQueryParams {
  page?: number;
  pageSize?: number;
  search?: string;
  signal?: AbortSignal;
}
