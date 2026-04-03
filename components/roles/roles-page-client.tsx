'use client'

import { useCallback, useEffect, useState } from 'react'
import { showToast } from '@/lib/hooks/use-toast'
import { roleService, RoleDto, RolePermissionResponseDto } from '@/lib/services/roles'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { AlertCircle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

export function RolesPageClient() {
  const [roles, setRoles] = useState<RoleDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null)
  const [rolePermissions, setRolePermissions] = useState<RolePermissionResponseDto | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set())
  const [isSaving, setIsSaving] = useState(false)

  // Cargar todos los roles
  const cargarRoles = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await roleService.obtenerTodosLosRoles()
      setRoles(data)
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : 'Error al cargar los roles'
      setError(mensaje)
      showToast('error', mensaje)
    } finally {
      setLoading(false)
    }
  }, [])

  // Cargar permisos de un rol
  const abrirPermisosDelRol = useCallback(
    async (rolId: string) => {
      try {
        const roleData = roles.find((r) => r.id === rolId)
        if (!roleData) return

        const permisos = await roleService.obtenerPermisosDelRol(rolId)
        setRolePermissions(permisos)
        setSelectedRoleId(rolId)
        setSelectedPermissions(new Set(permisos.permisosAsignados))
        setIsDialogOpen(true)
      } catch (err) {
        const mensaje = err instanceof Error ? err.message : 'Error al cargar los permisos'
        showToast('error', mensaje)
      }
    },
    [roles]
  )

  // Guardar cambios de permisos
  const guardarPermisos = useCallback(async () => {
    if (!selectedRoleId) return

    try {
      setIsSaving(true)
      await roleService.actualizarPermisosDelRol(
        selectedRoleId,
        Array.from(selectedPermissions)
      )
      showToast('success', 'Los permisos del rol se han actualizado correctamente')
      setIsDialogOpen(false)
      await cargarRoles()
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : 'Error al guardar los permisos'
      showToast('error', mensaje)
    } finally {
      setIsSaving(false)
    }
  }, [selectedRoleId, selectedPermissions, cargarRoles])

  // Alternar permiso
  const togglePermiso = useCallback((codigo: string) => {
    setSelectedPermissions((prev) => {
      const next = new Set(prev)
      if (next.has(codigo)) {
        next.delete(codigo)
      } else {
        next.add(codigo)
      }
      return next
    })
  }, [])

  // Cargar roles al montar
  useEffect(() => {
    cargarRoles()
  }, [cargarRoles])

  if (loading) {
    return <div className="p-6">Cargando roles...</div>
  }

  if (error) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="w-full">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Administración de Roles</h1>
        <Button onClick={cargarRoles} variant="outline">
          Actualizar
        </Button>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Sistema</TableHead>
              <TableHead className="w-24 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {roles.map((role) => (
              <TableRow key={role.id}>
                <TableCell className="font-medium">{role.nombre}</TableCell>
                <TableCell>{role.descripcion || '-'}</TableCell>
                <TableCell>
                  {role.esSistema ? (
                    <Badge variant="secondary">Sistema</Badge>
                  ) : (
                    <Badge variant="outline">Personalizado</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => abrirPermisosDelRol(role.id)}
                  >
                    Permisos
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Dialog de Permisos */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Permisos de {rolePermissions?.roleName}</DialogTitle>
          </DialogHeader>

          {rolePermissions && (
            <div className="space-y-6 py-4">
              {/* Permisos Disponibles */}
              <div>
                <h3 className="mb-4 font-semibold">Permisos Disponibles</h3>
                <div className="space-y-2">
                  {rolePermissions.permisosDisponibles.map((permiso) => (
                    <div
                      key={permiso.codigo}
                      className="flex items-start space-x-3 rounded-lg border p-3"
                    >
                      <input
                        type="checkbox"
                        id={permiso.codigo}
                        className="mt-0.5 h-4 w-4 rounded border border-primary"
                        checked={selectedPermissions.has(permiso.codigo)}
                        onChange={() => togglePermiso(permiso.codigo)}
                        disabled={isSaving}
                      />
                      <div className="flex-1">
                        <label
                          htmlFor={permiso.codigo}
                          className="cursor-pointer font-medium"
                        >
                          {permiso.codigo}
                        </label>
                        {permiso.descripcion && (
                          <p className="text-sm text-gray-600">{permiso.descripcion}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button onClick={guardarPermisos} disabled={isSaving}>
              {isSaving ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
