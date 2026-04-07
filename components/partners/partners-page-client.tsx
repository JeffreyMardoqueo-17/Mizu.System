"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Eye, FileUp, Loader2, Pencil, Plus, RefreshCw, Search, Trash2 } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiClientError } from "@/lib/api/client";
import { showToast } from "@/lib/hooks/use-toast";
import { usersAdminService } from "@/lib/services";
import type { AdminUserDetailDto, AdminUserListItemDto, AdminUserPaginatedResponseDto } from "@/lib/types";
import { PartnerDocumentsModal } from "./partner-documents-modal";

const PAGE_SIZE = 20;
const COUNTRY_CODE = "+503";
const GMAIL_SUFFIX = "@gmail.com";

function normalizeDuiInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 9);
  if (digits.length <= 8) {
    return digits;
  }

  return `${digits.slice(0, 8)}-${digits.slice(8)}`;
}

function sanitizeNameInput(value: string): string {
  return value.replace(/[^\p{L}\s]/gu, "");
}

function sanitizeEmailInput(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9@.]/g, "");
  const atIndex = cleaned.indexOf("@");

  if (atIndex === -1) {
    return cleaned;
  }

  return `${cleaned.slice(0, atIndex + 1)}${cleaned.slice(atIndex + 1).replace(/@/g, "")}`;
}

function normalizeGmailEmailInput(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9@.]/g, "");
  const localPart = cleaned.split("@")[0] ?? "";
  return `${localPart}${GMAIL_SUFFIX}`;
}

function normalizePhoneInput(value: string): string {
  const digits = value.replace(/\D/g, "");
  const localDigits = digits.length > 8 ? digits.slice(-8) : digits;

  if (localDigits.length <= 4) {
    return localDigits;
  }

  return `${localDigits.slice(0, 4)}-${localDigits.slice(4, 8)}`;
}

function isValidDui(value: string): boolean {
  return /^\d{8}-\d$/.test(value);
}

function isValidName(value: string): boolean {
  return /^[\p{L}\s]+$/u.test(value.trim());
}

function isValidEmail(value: string): boolean {
  return /^[a-zA-Z0-9.]+@[a-zA-Z0-9.]+$/.test(value.trim());
}

function isValidGmailEmail(value: string): boolean {
  return /^[a-zA-Z0-9.]+@gmail\.com$/i.test(value.trim());
}

function isValidPhone(value: string): boolean {
  return /^\d{4}-\d{4}$/.test(value.trim());
}

function formatDui(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 9) {
    return value;
  }

  return `${digits.slice(0, 8)}-${digits.slice(8)}`;
}

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  const localDigits = digits.length >= 8 ? digits.slice(-8) : digits;
  if (localDigits.length !== 8) {
    return value;
  }

  return `${localDigits.slice(0, 4)}-${localDigits.slice(4)}`;
}

export function PartnersPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [nombre, setNombre] = useState(sanitizeNameInput(searchParams.get("nombre") ?? ""));
  const [dui, setDui] = useState(normalizeDuiInput(searchParams.get("dui") ?? ""));
  const [correo, setCorreo] = useState(sanitizeEmailInput(searchParams.get("correo") ?? ""));
  const [estado, setEstado] = useState<"todos" | "activos" | "inactivos">((searchParams.get("estado") as "todos" | "activos" | "inactivos") ?? "todos");

  const [response, setResponse] = useState<AdminUserPaginatedResponseDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [page, setPage] = useState(Number(searchParams.get("page") ?? "1") || 1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [documentsModalOpen, setDocumentsModalOpen] = useState(false);

  const [selectedUser, setSelectedUser] = useState<AdminUserDetailDto | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);

  const [form, setForm] = useState({
    nombre: "",
    apellido: "",
    dui: "",
    correo: GMAIL_SUFFIX,
    telefono: "",
    direccion: "",
    activo: true,
  });

  const users = response?.items ?? [];

  const updateUrl = (
    targetPage: number,
    filters?: {
      nombre: string;
      dui: string;
      correo: string;
      estado: "todos" | "activos" | "inactivos";
    },
  ) => {
    const currentFilters = {
      nombre: filters?.nombre ?? nombre,
      dui: filters?.dui ?? dui,
      correo: filters?.correo ?? correo,
      estado: filters?.estado ?? estado,
    };

    const params = new URLSearchParams();
    if (targetPage > 1) params.set("page", String(targetPage));
    if (currentFilters.nombre.trim()) params.set("nombre", currentFilters.nombre.trim());
    if (currentFilters.dui.trim()) params.set("dui", currentFilters.dui.trim());
    if (currentFilters.correo.trim()) params.set("correo", currentFilters.correo.trim());
    if (currentFilters.estado !== "todos") params.set("estado", currentFilters.estado);

    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  const loadUsers = async (
    targetPage: number,
    refresh = false,
    filters?: {
      nombre: string;
      dui: string;
      correo: string;
      estado: "todos" | "activos" | "inactivos";
    },
  ) => {
    const currentFilters = {
      nombre: filters?.nombre ?? nombre,
      dui: filters?.dui ?? dui,
      correo: filters?.correo ?? correo,
      estado: filters?.estado ?? estado,
    };

    if (refresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    try {
      const data = await usersAdminService.list({
        page: targetPage,
        pageSize: PAGE_SIZE,
        nombre: currentFilters.nombre.trim() || undefined,
        dui: currentFilters.dui.trim() || undefined,
        correo: currentFilters.correo.trim() || undefined,
        estado: currentFilters.estado === "todos" ? undefined : currentFilters.estado === "activos",
      });

      setResponse(data);
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "No fue posible cargar usuarios.";
      showToast("error", message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    void loadUsers(page);
  }, [page]);

  const handleSearch = async () => {
    if (dui.trim() && !isValidDui(dui.trim())) {
      showToast("error", "El DUI debe tener el formato 00000000-0.");
      return;
    }

    if (correo.trim() && !isValidEmail(correo.trim())) {
      showToast("error", "El correo debe incluir @ y solo permite letras, numeros y punto.");
      return;
    }

    setPage(1);
    updateUrl(1);
    await loadUsers(1, true);
  };

  const handleReload = async () => {
    await loadUsers(page, true);
    showToast("info", "Listado actualizado.");
  };

  const handleClearFilters = async () => {
    const emptyFilters = {
      nombre: "",
      dui: "",
      correo: "",
      estado: "todos" as const,
    };

    setNombre(emptyFilters.nombre);
    setDui(emptyFilters.dui);
    setCorreo(emptyFilters.correo);
    setEstado(emptyFilters.estado);
    setPage(1);

    updateUrl(1, emptyFilters);
    await loadUsers(1, true, emptyFilters);
    showToast("info", "Filtros limpiados.");
  };

  const openCreateDialog = () => {
    setTemporaryPassword(null);
    setForm({ nombre: "", apellido: "", dui: "", correo: GMAIL_SUFFIX, telefono: "", direccion: "", activo: true });
    setCreateOpen(true);
  };

  const openViewDialog = async (userId: string) => {
    try {
      const detail = await usersAdminService.getById(userId);
      setSelectedUser(detail);
      setViewOpen(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo cargar el detalle del usuario.";
      showToast("error", message);
    }
  };

  const openEditDialog = async (userId: string) => {
    try {
      const detail = await usersAdminService.getById(userId);
      setSelectedUser(detail);
      setForm({
        nombre: sanitizeNameInput(detail.nombre),
        apellido: sanitizeNameInput(detail.apellido),
        dui: normalizeDuiInput(detail.dui),
        correo: detail.correo,
        telefono: normalizePhoneInput(detail.telefono),
        direccion: detail.direccion,
        activo: detail.activo,
      });
      setEditOpen(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo cargar el usuario para edicion.";
      showToast("error", message);
    }
  };

  const openDeleteDialog = async (userId: string) => {
    try {
      const detail = await usersAdminService.getById(userId);
      setSelectedUser(detail);
      setDeleteOpen(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo preparar la eliminacion.";
      showToast("error", message);
    }
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!isValidName(form.nombre) || !isValidName(form.apellido)) {
      showToast("error", "Nombre y apellido solo permiten letras.");
      return;
    }

    if (!isValidDui(form.dui)) {
      showToast("error", "El DUI debe tener el formato 00000000-0.");
      return;
    }

    if (!isValidGmailEmail(form.correo)) {
      showToast("error", "El correo debe ser Gmail y tener formato usuario@gmail.com.");
      return;
    }

    if (!isValidPhone(form.telefono)) {
      showToast("error", "El telefono debe tener formato 0000-0000.");
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await usersAdminService.create({
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        dui: form.dui.trim(),
        correo: form.correo.trim(),
        telefono: form.telefono.trim(),
        direccion: form.direccion.trim(),
      });
      setTemporaryPassword(created.temporaryPassword);
      showToast("success", "Usuario creado correctamente. No se generaron credenciales hasta asignarlo a una directiva.");
      await loadUsers(1, true);
      setPage(1);
      updateUrl(1);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo crear el usuario.";
      showToast("error", message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedUser) {
      return;
    }

    if (!isValidName(form.nombre) || !isValidName(form.apellido)) {
      showToast("error", "Nombre y apellido solo permiten letras.");
      return;
    }

    if (!isValidDui(form.dui)) {
      showToast("error", "El DUI debe tener el formato 00000000-0.");
      return;
    }

    if (!isValidEmail(form.correo)) {
      showToast("error", "El correo debe incluir @ y solo permite letras, numeros y punto.");
      return;
    }

    if (!isValidPhone(form.telefono)) {
      showToast("error", "El telefono debe tener formato 0000-0000.");
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await usersAdminService.update(selectedUser.id, {
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        dui: form.dui.trim(),
        correo: form.correo.trim(),
        telefono: form.telefono.trim(),
        direccion: form.direccion.trim(),
        activo: form.activo,
      });

      setSelectedUser(updated);
      showToast("success", "Usuario actualizado.");
      await loadUsers(page, true);
      setEditOpen(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo actualizar el usuario.";
      showToast("error", message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedUser) {
      return;
    }

    setIsSubmitting(true);
    try {
      await usersAdminService.softDelete(selectedUser.id);
      showToast("success", "Usuario eliminado logicamente.");
      setDeleteOpen(false);
      setSelectedUser(null);
      await loadUsers(page, true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo eliminar el usuario.";
      showToast("error", message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateForm = (key: keyof typeof form, value: string | boolean) => {
    if (typeof value === "boolean") {
      setForm((prev) => ({ ...prev, [key]: value }));
      return;
    }

    let nextValue = value;
    if (key === "dui") {
      nextValue = normalizeDuiInput(value);
    }
    if (key === "nombre" || key === "apellido") {
      nextValue = sanitizeNameInput(value);
    }
    if (key === "correo") {
      nextValue = sanitizeEmailInput(value);
    }
    if (key === "telefono") {
      nextValue = normalizePhoneInput(value);
    }

    setForm((prev) => ({ ...prev, [key]: nextValue }));
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">Usuarios</p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">Administracion de socios</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Gestiona datos personales y estado con paginacion optimizada. Los roles solo se administran desde directivas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button onClick={openCreateDialog} className="rounded-full px-5">
            <Plus className="size-4" />
            Crear usuario
          </Button>
          <Badge variant="outline">{response?.total ?? 0} registro(s)</Badge>
          <Button variant="outline" onClick={handleReload} disabled={isLoading || isRefreshing} className="rounded-full px-5">
            {isRefreshing ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            Recargar
          </Button>
        </div>
      </header>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Filtros avanzados</CardTitle>
          <CardDescription>Filtra por DUI, nombre, correo o estado sin cargar todos los usuarios de una sola vez.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-2">
              <Label htmlFor="dui">DUI</Label>
              <Input
                id="dui"
                value={dui}
                onChange={(e) => setDui(normalizeDuiInput(e.target.value))}
                placeholder="00000000-0"
                maxLength={10}
                inputMode="numeric"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre</Label>
              <Input
                id="nombre"
                value={nombre}
                onChange={(e) => setNombre(sanitizeNameInput(e.target.value))}
                placeholder="Jeffrey Mardoqueo"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="correo">Correo</Label>
              <Input
                id="correo"
                value={correo}
                onChange={(e) => setCorreo(sanitizeEmailInput(e.target.value))}
                placeholder="usuario@dominio.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="estado">Estado</Label>
              <select
                id="estado"
                value={estado}
                onChange={(e) => setEstado(e.target.value as "todos" | "activos" | "inactivos")}
                className="h-9 w-full rounded-sm border border-input bg-background px-2 text-sm"
              >
                <option value="todos">Todos</option>
                <option value="activos">Activos</option>
                <option value="inactivos">Inactivos</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleSearch} disabled={isLoading} className="rounded-full px-5">
              <Search className="size-4" />
              Buscar
            </Button>
            <Button variant="outline" onClick={handleClearFilters} disabled={isLoading || isRefreshing} className="rounded-full px-5">
              Limpiar
            </Button>
          </div>

          <div className="rounded-md border border-border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>DUI</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Telefono</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      <Loader2 className="mx-auto size-4 animate-spin" />
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">Sin resultados para los filtros aplicados.</TableCell>
                  </TableRow>
                ) : (
                  users.map((user: AdminUserListItemDto) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.nombre} {user.apellido}</TableCell>
                      <TableCell><Badge variant="secondary">{user.rol}</Badge></TableCell>
                      <TableCell>{formatDui(user.dui)}</TableCell>
                      <TableCell>{user.correo}</TableCell>
                      <TableCell>{formatPhone(user.telefono)}</TableCell>
                      <TableCell>
                        <Badge variant={user.activo ? "default" : "outline"}>{user.activo ? "Activo" : "Inactivo"}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" className="rounded-full px-4" onClick={() => void openViewDialog(user.id)}>
                            <Eye className="size-4" /> Ver mas
                          </Button>
                          <Button size="sm" variant="secondary" className="rounded-full px-4" onClick={() => void openEditDialog(user.id)}>
                            <Pencil className="size-4" /> Editar
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="rounded-full px-4"
                            onClick={() => {
                              setSelectedUser(user as unknown as AdminUserDetailDto);
                              setDocumentsModalOpen(true);
                            }}
                            title="Gestionar documentos"
                          >
                            <FileUp className="size-4" /> Documentos
                          </Button>
                          <Button size="sm" variant="destructive" className="rounded-full px-4" onClick={() => void openDeleteDialog(user.id)}>
                            <Trash2 className="size-4" /> Eliminar
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Pagina {response?.page ?? 1} de {response?.totalPages ?? 1}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="rounded-full px-5"
                onClick={() => {
                  const target = Math.max(1, page - 1);
                  setPage(target);
                  updateUrl(target);
                }}
                disabled={!response?.hasPrevious}
              >
                <ChevronLeft className="size-4" /> Anterior
              </Button>
              <Button
                variant="outline"
                className="rounded-full px-5"
                onClick={() => {
                  const target = page + 1;
                  setPage(target);
                  updateUrl(target);
                }}
                disabled={!response?.hasNext}
              >
                Siguiente <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Crear usuario</DialogTitle>
            <DialogDescription>Crea un usuario socio como registro base. Sus credenciales se generan cuando se asigna a una directiva.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleCreate}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="create-nombre">Nombre</Label><Input id="create-nombre" required value={form.nombre} onChange={(e) => updateForm("nombre", e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="create-apellido">Apellido</Label><Input id="create-apellido" required value={form.apellido} onChange={(e) => updateForm("apellido", e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="create-dui">DUI</Label><Input id="create-dui" required value={form.dui} onChange={(e) => updateForm("dui", e.target.value)} placeholder="00000000-0" maxLength={10} inputMode="numeric" /></div>
              <div className="space-y-2"><Label htmlFor="create-correo">Correo</Label><Input id="create-correo" type="text" inputMode="email" required value={form.correo} onChange={(e) => updateForm("correo", normalizeGmailEmailInput(e.target.value))} /></div>
              <div className="space-y-2"><Label htmlFor="create-telefono">Telefono</Label><div className="flex rounded-md border border-input bg-background"><span className="inline-flex items-center border-r border-input px-3 text-sm text-muted-foreground">{COUNTRY_CODE}</span><Input id="create-telefono" required value={form.telefono} onChange={(e) => updateForm("telefono", e.target.value)} placeholder="0000-0000" className="border-0 focus-visible:ring-0" maxLength={9} inputMode="numeric" /></div></div>
              <div className="space-y-2 md:col-span-2"><Label htmlFor="create-direccion">Direccion</Label><Input id="create-direccion" required value={form.direccion} onChange={(e) => updateForm("direccion", e.target.value)} /></div>
            </div>
            {temporaryPassword ? (
              <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
                <p className="font-medium">Contrasena temporal generada</p>
                <p className="mt-1 font-mono tracking-wide">{temporaryPassword}</p>
              </div>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="outline" className="rounded-full px-5" onClick={() => setCreateOpen(false)}>Cerrar</Button>
              <Button type="submit" className="rounded-full px-5" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Crear usuario
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Detalle de usuario</DialogTitle>
            <DialogDescription>Informacion personal y estado actual del socio.</DialogDescription>
          </DialogHeader>
          {selectedUser ? (
            <div className="space-y-3 text-sm">
              <p><strong>Nombre:</strong> {selectedUser.nombre} {selectedUser.apellido}</p>
              <p><strong>Rol:</strong> {selectedUser.rol}</p>
              <p><strong>DUI:</strong> {formatDui(selectedUser.dui)}</p>
              <p><strong>Correo:</strong> {selectedUser.correo}</p>
              <p><strong>Telefono:</strong> {formatPhone(selectedUser.telefono)}</p>
              <p><strong>Direccion:</strong> {selectedUser.direccion}</p>
              <div className="flex items-center gap-2">
                <Badge variant={selectedUser.activo ? "default" : "outline"}>{selectedUser.activo ? "Activo" : "Inactivo"}</Badge>
                {selectedUser.mustChangePassword ? <Badge variant="outline">Debe cambiar contrasena</Badge> : null}
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" className="rounded-full px-5" onClick={() => setViewOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar usuario</DialogTitle>
            <DialogDescription>Actualiza informacion personal y estado sin cambiar roles.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleUpdate}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="edit-nombre">Nombre</Label><Input id="edit-nombre" required value={form.nombre} onChange={(e) => updateForm("nombre", e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="edit-apellido">Apellido</Label><Input id="edit-apellido" required value={form.apellido} onChange={(e) => updateForm("apellido", e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="edit-dui">DUI</Label><Input id="edit-dui" required value={form.dui} onChange={(e) => updateForm("dui", e.target.value)} placeholder="00000000-0" maxLength={10} inputMode="numeric" /></div>
              <div className="space-y-2"><Label htmlFor="edit-correo">Correo</Label><Input id="edit-correo" type="text" inputMode="email" required value={form.correo} onChange={(e) => updateForm("correo", e.target.value)} /></div>
              <div className="space-y-2"><Label htmlFor="edit-telefono">Telefono</Label><div className="flex rounded-md border border-input bg-background"><span className="inline-flex items-center border-r border-input px-3 text-sm text-muted-foreground">{COUNTRY_CODE}</span><Input id="edit-telefono" required value={form.telefono} onChange={(e) => updateForm("telefono", e.target.value)} placeholder="0000-0000" className="border-0 focus-visible:ring-0" maxLength={9} inputMode="numeric" /></div></div>
              <div className="space-y-2 md:col-span-2"><Label htmlFor="edit-direccion">Direccion</Label><Input id="edit-direccion" required value={form.direccion} onChange={(e) => updateForm("direccion", e.target.value)} /></div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="edit-estado">Estado</Label>
                <select
                  id="edit-estado"
                  className="h-9 w-full rounded-sm border border-input bg-background px-2 text-sm"
                  value={form.activo ? "activo" : "inactivo"}
                  onChange={(e) => updateForm("activo", e.target.value === "activo")}
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" className="rounded-full px-5" onClick={() => setEditOpen(false)}>Cancelar</Button>
              <Button type="submit" className="rounded-full px-5" disabled={isSubmitting}>
                {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Pencil className="size-4" />} Guardar cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar usuario</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion realiza eliminacion logica. El usuario {selectedUser?.nombre} {selectedUser?.apellido} dejara de estar disponible en listados activos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()} disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <PartnerDocumentsModal
        isOpen={documentsModalOpen}
        onOpenChange={setDocumentsModalOpen}
        partnerId={selectedUser?.id ?? ""}
        partnerName={selectedUser ? `${selectedUser.nombre} ${selectedUser.apellido}` : ""}
      />
    </div>
  );
}
