export interface AdminUserListItemDto {
  id: string;
  tenantId: string;
  nombre: string;
  apellido: string;
  dui: string;
  correo: string;
  telefono: string;
  rol: string;
  activo: boolean;
  fechaCreacion: string;
  fechaActualizacion?: string | null;
}

export interface AdminUserDetailDto {
  id: string;
  tenantId: string;
  nombre: string;
  apellido: string;
  dui: string;
  correo: string;
  telefono: string;
  direccion: string;
  rol: string;
  activo: boolean;
  eliminado: boolean;
  mustChangePassword: boolean;
  fechaCreacion: string;
  fechaActualizacion?: string | null;
}

export interface AdminUserPaginatedResponseDto {
  items: AdminUserListItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}

export interface CreateAdminUserRequestDto {
  nombre: string;
  apellido: string;
  dui: string;
  correo: string;
  telefono: string;
  direccion: string;
}

export interface UpdateAdminUserRequestDto {
  nombre: string;
  apellido: string;
  dui: string;
  correo: string;
  telefono: string;
  direccion: string;
  activo: boolean;
}

export interface AdminUserCreateResponseDto {
  usuario: AdminUserDetailDto;
  temporaryPassword: string;
}
