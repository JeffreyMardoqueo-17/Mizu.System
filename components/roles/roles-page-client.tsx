'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { ApiClientError } from '@/lib/api/client'
import { showToast } from '@/lib/hooks/use-toast'
import { roleService, RoleDto, RolePermissionResponseDto } from '@/lib/services/roles'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, Plus, Pencil, Trash2, ChevronRight, ChevronLeft, Search } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'

type RoleFormState = {
  nombre: string
  descripcion: string
}

const EMPTY_ROLE_FORM: RoleFormState = {
  nombre: '',
  descripcion: '',
}

export function RolesPageClient() {
  const [roles, setRoles] = useState<RoleDto[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [isRoleDialogOpen, setIsRoleDialogOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<RoleDto | null>(null)
  const [roleForm, setRoleForm] = useState<RoleFormState>(EMPTY_ROLE_FORM)
  const [isSavingRole, setIsSavingRole] = useState(false)

  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null)
  const [rolePermissions, setRolePermissions] = useState<RolePermissionResponseDto | null>(null)
  const [isPermissionDialogOpen, setIsPermissionDialogOpen] = useState(false)
  const [selectedPermissions, setSelectedPermissions] = useState<Set<string>>(new Set())
  const [permissionSearch, setPermissionSearch] = useState('')
  const [isSavingPermissions, setIsSavingPermissions] = useState(false)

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

  const abrirDialogCrearRol = useCallback(() => {
    setEditingRole(null)
    setRoleForm(EMPTY_ROLE_FORM)
    setIsRoleDialogOpen(true)
  }, [])

  const abrirDialogEditarRol = useCallback((rol: RoleDto) => {
    setEditingRole(rol)
    setRoleForm({
      nombre: rol.nombre,
      descripcion: rol.descripcion ?? '',
    })
    setIsRoleDialogOpen(true)
  }, [])

  const guardarRol = useCallback(async () => {
    const nombre = roleForm.nombre.trim()
    const descripcion = roleForm.descripcion.trim()

    if (!nombre) {
      showToast('warning', 'El nombre del rol es obligatorio')
      return
    }

    try {
      setIsSavingRole(true)

      if (editingRole) {
        await roleService.actualizarRol(editingRole.id, {
          nombre,
          descripcion: descripcion || null,
        })
        showToast('success', 'Rol actualizado correctamente')
      } else {
        await roleService.crearRol({
          nombre,
          descripcion: descripcion || null,
        })
        showToast('success', 'Rol creado correctamente')
      }

      setIsRoleDialogOpen(false)
      await cargarRoles()
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : 'No fue posible guardar el rol'
      showToast('error', mensaje)
    } finally {
      setIsSavingRole(false)
    }
  }, [cargarRoles, editingRole, roleForm])

  const eliminarRol = useCallback(async (rol: RoleDto) => {
    if (rol.esSistema) {
      showToast('warning', 'Los roles del sistema no se pueden eliminar')
      return
    }

    const confirmado = window.confirm(`¿Eliminar el rol "${rol.nombre}"?`)
    if (!confirmado) {
      return
    }

    try {
      await roleService.eliminarRol(rol.id)
      showToast('success', 'Rol eliminado correctamente')
      await cargarRoles()
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : 'No se pudo eliminar el rol'
      showToast('error', mensaje)
    }
  }, [cargarRoles])

  const abrirPermisosDelRol = useCallback(async (rolId: string) => {
    try {
      const permisos = await roleService.obtenerPermisosDelRol(rolId)
      setRolePermissions(permisos)
      setSelectedRoleId(rolId)
      setSelectedPermissions(new Set(permisos.permisosAsignados))
      setPermissionSearch('')
      setIsPermissionDialogOpen(true)
    } catch (err) {
      const mensaje = err instanceof Error ? err.message : 'Error al cargar los permisos del rol'
      showToast('error', mensaje)
    }
  }, [])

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

  const asignarTodosFiltrados = useCallback(() => {
    if (!rolePermissions) {
      return
    }

    const filtro = permissionSearch.trim().toLowerCase()
    setSelectedPermissions((prev) => {
      const next = new Set(prev)
      rolePermissions.permisosDisponibles
        .filter((p) => {
          if (!filtro) {
            return true
          }
          return p.codigo.toLowerCase().includes(filtro) || (p.descripcion ?? '').toLowerCase().includes(filtro)
        })
        .forEach((p) => next.add(p.codigo))
      return next
    })
  }, [permissionSearch, rolePermissions])

  const quitarTodosFiltrados = useCallback(() => {
    if (!rolePermissions) {
      return
    }

    const filtro = permissionSearch.trim().toLowerCase()
    setSelectedPermissions((prev) => {
      const next = new Set(prev)
      rolePermissions.permisosDisponibles
        .filter((p) => {
          if (!filtro) {
            return true
          }
          return p.codigo.toLowerCase().includes(filtro) || (p.descripcion ?? '').toLowerCase().includes(filtro)
        })
        .forEach((p) => next.delete(p.codigo))
      return next
    })
  }, [permissionSearch, rolePermissions])

  const guardarPermisos = useCallback(async () => {
    if (!selectedRoleId) {
      return
    }

    try {
      setIsSavingPermissions(true)
      await roleService.actualizarPermisosDelRol(selectedRoleId, Array.from(selectedPermissions))
      showToast('success', 'Permisos actualizados correctamente')
      setIsPermissionDialogOpen(false)
      await cargarRoles()
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'DIRECTIVA_NOT_ACTIVE') {
        showToast('error', 'Tu sesión ya no es válida para este período de directiva')
      } else {
        const mensaje = err instanceof Error ? err.message : 'No se pudieron guardar los permisos'
        showToast('error', mensaje)
      }
    } finally {
      setIsSavingPermissions(false)
    }
  }, [cargarRoles, selectedPermissions, selectedRoleId])

  const permisosDisponiblesFiltrados = useMemo(() => {
    if (!rolePermissions) {
      return []
    }

    const filtro = permissionSearch.trim().toLowerCase()
    if (!filtro) {
      return rolePermissions.permisosDisponibles
    }

    return rolePermissions.permisosDisponibles.filter((permiso) => {
      const descripcion = permiso.descripcion ?? ''
      return permiso.codigo.toLowerCase().includes(filtro) || descripcion.toLowerCase().includes(filtro)
    })
  }, [permissionSearch, rolePermissions])

  const permisosAsignadosOrdenados = useMemo(() => {
    return Array.from(selectedPermissions).sort((a, b) => a.localeCompare(b))
  }, [selectedPermissions])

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
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Administración de Roles</h1>
          <p className="text-sm text-muted-foreground">Define roles y controla permisos por perfil.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={cargarRoles} variant="outline">Actualizar</Button>
          <Button onClick={abrirDialogCrearRol} className="gap-2">
            <Plus className="h-4 w-4" />
            Nuevo rol
          </Button>
        </div>
      </div>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rol</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead>Permisos</TableHead>
              <TableHead>Sistema</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {roles.map((rol) => (
              <TableRow key={rol.id}>
                <TableCell className="font-medium">{rol.nombre}</TableCell>
                <TableCell>{rol.descripcion || '-'}</TableCell>
                <TableCell>
                  <Badge variant="outline">{rol.permisos.length} permisos</Badge>
                </TableCell>
                <TableCell>
                  {rol.esSistema ? <Badge variant="secondary">Sistema</Badge> : <Badge variant="outline">Custom</Badge>}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => abrirPermisosDelRol(rol.id)}>
                      Permisos
                    </Button>
                    <Button size="icon" variant="outline" onClick={() => abrirDialogEditarRol(rol)} disabled={rol.esSistema}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="destructive" onClick={() => eliminarRol(rol)} disabled={rol.esSistema}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={isRoleDialogOpen} onOpenChange={setIsRoleDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingRole ? 'Editar rol' : 'Crear rol'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="role-name">Nombre</Label>
              <Input
                id="role-name"
                value={roleForm.nombre}
                onChange={(event) => setRoleForm((prev) => ({ ...prev, nombre: event.target.value }))}
                placeholder="Ej. Operador"
                disabled={isSavingRole}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-description">Descripción</Label>
              <Input
                id="role-description"
                value={roleForm.descripcion}
                onChange={(event) => setRoleForm((prev) => ({ ...prev, descripcion: event.target.value }))}
                placeholder="Descripción corta del rol"
                disabled={isSavingRole}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsRoleDialogOpen(false)} disabled={isSavingRole}>Cancelar</Button>
            <Button onClick={guardarRol} disabled={isSavingRole}>{isSavingRole ? 'Guardando...' : 'Guardar'}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isPermissionDialogOpen} onOpenChange={setIsPermissionDialogOpen}>
        <DialogContent className="max-w-6xl">
          <DialogHeader>
            <DialogTitle>Permisos de {rolePermissions?.roleName}</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4 py-2 lg:grid-cols-[1fr_auto_1fr]">
            <div className="rounded-md border p-3">
              <div className="mb-3 flex items-center gap-2">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  value={permissionSearch}
                  onChange={(event) => setPermissionSearch(event.target.value)}
                  placeholder="Filtrar permisos..."
                  disabled={isSavingPermissions}
                />
              </div>
              <p className="mb-2 text-sm font-medium">Disponibles ({permisosDisponiblesFiltrados.length})</p>
              <div className="max-h-88 space-y-2 overflow-y-auto pr-1">
                {permisosDisponiblesFiltrados.map((permiso) => (
                  <label key={permiso.codigo} className="flex cursor-pointer items-start gap-3 rounded-md border p-2.5 hover:bg-muted/40">
                    <input
                      type="checkbox"
                      checked={selectedPermissions.has(permiso.codigo)}
                      onChange={() => togglePermiso(permiso.codigo)}
                      disabled={isSavingPermissions}
                      className="mt-1 h-4 w-4 rounded border border-primary"
                    />
                    <div>
                      <p className="text-sm font-medium">{permiso.codigo}</p>
                      {permiso.descripcion ? <p className="text-xs text-muted-foreground">{permiso.descripcion}</p> : null}
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 lg:flex-col">
              <Button variant="outline" size="icon" onClick={asignarTodosFiltrados} disabled={isSavingPermissions}>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={quitarTodosFiltrados} disabled={isSavingPermissions}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </div>

            <div className="rounded-md border p-3">
              <p className="mb-2 text-sm font-medium">Asignados ({permisosAsignadosOrdenados.length})</p>
              <div className="max-h-100 space-y-1 overflow-y-auto pr-1">
                {permisosAsignadosOrdenados.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No hay permisos asignados.</p>
                ) : (
                  permisosAsignadosOrdenados.map((codigo) => (
                    <div key={codigo} className="flex items-center justify-between rounded-md border px-2.5 py-2">
                      <span className="text-sm">{codigo}</span>
                      <Button size="sm" variant="ghost" onClick={() => togglePermiso(codigo)} disabled={isSavingPermissions}>
                        Quitar
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsPermissionDialogOpen(false)} disabled={isSavingPermissions}>Cancelar</Button>
            <Button onClick={guardarPermisos} disabled={isSavingPermissions}>{isSavingPermissions ? 'Guardando...' : 'Guardar cambios'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
