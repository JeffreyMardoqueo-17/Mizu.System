import type { ConsumoTramoDto, TenantConfigDto } from "./config";

// DTOs del Backend - Auth

// User en frontend
export interface User {
  id: string;
  email: string;
  name: string;
  firstName?: string;
  lastName?: string;
  role: string;
  tenantId: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// Request: POST /auth/login
export interface LoginDto {
  correo: string;
  password: string;
}

// Request: POST /auth/register-tenant
export interface TenantUsuarioRegistroDto {
  tenant: TenantRegistroDto;
  usuario: UsuarioRegistroDto;
  configuracionInicial?: InitialTenantConfigDto;
}

export interface InitialTenantConfigDto {
  moneda?: string;
  limiteConsumoFijo?: number;
  precioConsumoFijo?: number;
  tramosConsumo?: ConsumoTramoDto[];
  multaRetraso?: number;
  multaNoAsistirReunion?: number;
  multaNoAsistirTrabajo?: number;
  permitirMultiplesContadores?: boolean;
  maximoContadoresPorUsuario?: number;
}

export interface TenantRegistroDto {
  nombre: string;
  direccion: string;
}

export interface UsuarioRegistroDto {
  nombre: string;
  apellido: string;
  dui: string;
  correo: string;
  telefono: string;
  direccion: string;
  password: string;
}

// Request: POST /auth/refresh-token
export interface RefreshTokenRequestDto {
  refreshToken: string;
}

// Response: Login
export interface LoginResponseDto {
  tenantId: string;
  usuarioId: string;
  nombre: string;
  apellido: string;
  rol: string;
  refreshToken: string;
  mustChangePassword: boolean;
}

// Response: Register
export interface RegisterTenantResponse {
  usuario: {
    id: string;
    tenantId: string;
    nombre: string;
    apellido: string;
    correo: string;
    telefono: string;
    direccion: string;
    rol: string;
    fechaCreacion: string;
  };
  tenant: {
    id: string;
    nombre: string;
    direccion: string;
    logoUrl: string | null;
    fechaCreacion: string;
    configuracion: TenantConfigDto | null;
  };
}

// User Info guardado en localStorage
export interface UserInfo {
  id: string;
  tenantId: string;
  rol: string;
  refreshToken: string;
  nombre: string;
  apellido: string;
  correo: string;
  mustChangePassword?: boolean;
}
