import { apiClient } from '@/lib/api/client'

export interface RoleDto {
  id: string
  nombre: string
  descripcion: string | null
  esSistema: boolean
  permisos: string[]
}

export interface PermisoDto {
  id: string
  codigo: string
  descripcion: string | null
}

export interface RolePermissionResponseDto {
  roleId: string
  roleName: string
  permisosDisponibles: PermisoDto[]
  permisosAsignados: string[]
}

export const roleService = {
  // Obtener todos los roles
  async obtenerTodosLosRoles() {
    const roles = await apiClient.get<RoleDto[]>('/roles')
    return roles
  },

  // Obtener permisos de un rol específico
  async obtenerPermisosDelRol(rolId: string) {
    const permisos = await apiClient.get<RolePermissionResponseDto>(
      `/roles/${rolId}/permissions`
    )
    return permisos
  },

  // Obtener todos los permisos disponibles
  async obtenerTodosLosPermisos() {
    const permisos = await apiClient.get<PermisoDto[]>(
      '/roles/permissions/all'
    )
    return permisos
  },

  async crearRol(payload: { nombre: string; descripcion?: string | null }) {
    return apiClient.post<RoleDto>('/roles', payload)
  },

  async actualizarRol(rolId: string, payload: { nombre: string; descripcion?: string | null }) {
    return apiClient.put<RoleDto>(`/roles/${rolId}`, payload)
  },

  async eliminarRol(rolId: string) {
    await apiClient.delete<void>(`/roles/${rolId}`)
  },

  // Actualizar permisos de un rol
  async actualizarPermisosDelRol(
    rolId: string,
    permisoCodigos: string[]
  ) {
    await apiClient.put(`/roles/${rolId}/permissions`, {
      permisoCodigos,
    })
  },
}
