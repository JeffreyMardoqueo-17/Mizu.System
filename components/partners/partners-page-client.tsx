"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Eye, FileUp, Gauge, Loader2, Pencil, Plus, RefreshCw, Search, Trash2, TriangleAlert } from "lucide-react";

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
import { metersService, usersAdminService } from "@/lib/services";
import type {
  AdminUserDetailDto,
  AdminUserListItemDto,
  AdminUserPaginatedResponseDto,
  MeterListResponseDto,
  MeterRuleConflictReportDto,
} from "@/lib/types";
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

function normalizeDocumentsTab(value: string | null): "gallery" | "upload" | "replace" {
  if (value === "upload" || value === "replace") {
    return value;
  }

  return "gallery";
}

function normalizeMetersOpen(value: string | null): boolean {
  return value === "1";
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
  const [metersOpen, setMetersOpen] = useState(false);
  const [documentsModalTab, setDocumentsModalTab] = useState<"gallery" | "upload" | "replace">(
    normalizeDocumentsTab(searchParams.get("docsTab")),
  );
  const [metersData, setMetersData] = useState<MeterListResponseDto | null>(null);
  const [isMetersLoading, setIsMetersLoading] = useState(false);
  const [isAssigningMeter, setIsAssigningMeter] = useState(false);
  const [isUpdatingMeterStatus, setIsUpdatingMeterStatus] = useState<string | null>(null);
  const [meterConflictReport, setMeterConflictReport] = useState<MeterRuleConflictReportDto | null>(null);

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

  useEffect(() => {
    void loadMeterConflicts();
  }, []);

  useEffect(() => {
    setDocumentsModalTab(normalizeDocumentsTab(searchParams.get("docsTab")));
  }, [searchParams]);

  useEffect(() => {
    const partnerIdFromUrl = searchParams.get("partnerDocs");
    if (!partnerIdFromUrl) {
      return;
    }

    if (selectedUser?.id === partnerIdFromUrl) {
      setDocumentsModalOpen(true);
      return;
    }

    const matchingUser = users.find((user) => user.id === partnerIdFromUrl);
    if (matchingUser) {
      setSelectedUser(matchingUser as unknown as AdminUserDetailDto);
      setDocumentsModalOpen(true);
      return;
    }

    void (async () => {
      try {
        const detail = await usersAdminService.getById(partnerIdFromUrl);
        setSelectedUser(detail);
        setDocumentsModalOpen(true);
      } catch {
        showToast("error", "No se pudo abrir el modal de documentos desde la URL.");
      }
    })();
  }, [searchParams, selectedUser?.id, users]);

  useEffect(() => {
    const partnerIdFromUrl = searchParams.get("partnerMeters");
    const shouldOpen = normalizeMetersOpen(searchParams.get("metersOpen"));

    if (!partnerIdFromUrl || !shouldOpen) {
      return;
    }

    if (selectedUser?.id === partnerIdFromUrl) {
      setMetersOpen(true);
      void loadMetersForUser(partnerIdFromUrl);
      return;
    }

    const matchingUser = users.find((user) => user.id === partnerIdFromUrl);
    if (matchingUser) {
      setSelectedUser(matchingUser as unknown as AdminUserDetailDto);
      setMetersOpen(true);
      void loadMetersForUser(partnerIdFromUrl);
      return;
    }

    void (async () => {
      try {
        const detail = await usersAdminService.getById(partnerIdFromUrl);
        setSelectedUser(detail);
        setMetersOpen(true);
        await loadMetersForUser(partnerIdFromUrl);
      } catch {
        showToast("error", "No se pudo abrir el modal de contadores desde la URL.");
      }
    })();
  }, [searchParams, selectedUser?.id, users]);

  const updateDocumentsUrl = (partnerId: string | null, tab: "gallery" | "upload" | "replace" = "gallery") => {
    const params = new URLSearchParams(searchParams.toString());

    if (!partnerId) {
      params.delete("partnerDocs");
      params.delete("docsTab");
    } else {
      params.set("partnerDocs", partnerId);
      params.set("docsTab", tab);
    }

    const nextQuery = params.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  };

  const updateMetersUrl = (partnerId: string | null, open: boolean) => {
    const params = new URLSearchParams(searchParams.toString());

    if (!partnerId || !open) {
      params.delete("partnerMeters");
      params.delete("metersOpen");
    } else {
      params.set("partnerMeters", partnerId);
      params.set("metersOpen", "1");
    }

    const nextQuery = params.toString();
    router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, { scroll: false });
  };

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
    await loadMeterConflicts();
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
      setCreateOpen(false);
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
      const estadoAnterior = selectedUser.activo;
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
      if (estadoAnterior && !updated.activo) {
        showToast("warning", "Usuario desactivado: se desactivaron sus contadores y queda fuera del flujo operativo.");
      } else if (!estadoAnterior && updated.activo) {
        showToast("success", "Usuario reactivado: se reactivaron sus contadores segun la regla vigente.");
      } else {
        showToast("success", "Usuario actualizado.");
      }

      await loadUsers(page, true);
      await loadMeterConflicts();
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

  const openDocumentsDialog = (user: AdminUserListItemDto) => {
    setSelectedUser(user as unknown as AdminUserDetailDto);
    setDocumentsModalOpen(true);
    const nextTab = "gallery" as const;
    setDocumentsModalTab(nextTab);
    updateDocumentsUrl(user.id, nextTab);
  };

  const loadMetersForUser = async (userId: string) => {
    setIsMetersLoading(true);
    try {
      const listResult = await metersService.listByUsuario(userId);
      setMetersData(listResult);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudieron cargar los contadores.";
      showToast("error", message);
    } finally {
      setIsMetersLoading(false);
    }
  };

  const loadMeterConflicts = async () => {
    try {
      const report = await metersService.getActiveConflicts();
      setMeterConflictReport(report);
    } catch {
      setMeterConflictReport(null);
    }
  };

  const openMetersDialog = async (user: AdminUserListItemDto) => {
    setSelectedUser(user as unknown as AdminUserDetailDto);
    setMetersOpen(true);
    updateMetersUrl(user.id, true);
    await loadMetersForUser(user.id);
  };

  const handleAssignMeter = async () => {
    if (!selectedUser) {
      return;
    }

    setIsAssigningMeter(true);
    try {
      const response = await metersService.assign(selectedUser.id);
      showToast("success", response.message);
      await loadMetersForUser(selectedUser.id);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo asignar el contador.";
      showToast("error", message);
    } finally {
      setIsAssigningMeter(false);
    }
  };

  const handleUpdateMeterStatus = async (meterId: string, activo: boolean) => {
    if (!selectedUser) {
      return;
    }

    setIsUpdatingMeterStatus(meterId);
    try {
      const response = await metersService.updateStatus(meterId, activo);
      showToast("success", response.message);
      await loadMetersForUser(selectedUser.id);
      await loadMeterConflicts();
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo actualizar el estado del contador.";
      showToast("error", message);
    } finally {
      setIsUpdatingMeterStatus(null);
    }
  };

  const handleDocumentsModalOpenChange = (open: boolean) => {
    setDocumentsModalOpen(open);
    if (!open) {
      updateDocumentsUrl(null);
    } else if (selectedUser?.id) {
      updateDocumentsUrl(selectedUser.id, documentsModalTab);
    }
  };

  const handleDocumentsTabChange = (tab: "gallery" | "upload" | "replace") => {
    setDocumentsModalTab(tab);
    if (selectedUser?.id) {
      updateDocumentsUrl(selectedUser.id, tab);
    }
  };

  const handleMetersModalOpenChange = (open: boolean) => {
    setMetersOpen(open);
    if (!open) {
      updateMetersUrl(null, false);
      return;
    }

    if (selectedUser?.id) {
      updateMetersUrl(selectedUser.id, true);
    }
  };

  const maximoActivosPermitidos = metersData?.maximoActivosPermitidos
    ?? (metersData?.permitirMultiplesContadores
      ? (metersData?.maximoContadoresPorUsuario ?? 1)
      : 1);
  const excedeReglaActivos = (metersData?.excedeReglaActivos ?? false)
    || ((metersData?.totalActivos ?? 0) > maximoActivosPermitidos);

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
          {meterConflictReport && meterConflictReport.totalUsuariosEnConflicto > 0 ? (
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
              <div className="flex items-start gap-2">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p>
                    Hay {meterConflictReport.totalUsuariosEnConflicto} usuario(s) con mas de {meterConflictReport.maximoActivosPermitidos} contador(es) activo(s), no concuerda con la regla actual.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        const first = meterConflictReport.usuariosEnConflicto[0];
                        if (!first) {
                          return;
                        }

                        router.push(`/partners?partnerMeters=${first.usuarioId}&metersOpen=1`);
                      }}
                    >
                      Revisar primer caso
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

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
                            onClick={() => openDocumentsDialog(user)}
                            title="Gestionar documentos"
                          >
                            <FileUp className="size-4" /> Documentos
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full px-4"
                            onClick={() => void openMetersDialog(user)}
                            title="Gestionar contadores"
                          >
                            <Gauge className="size-4" /> Contadores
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

      <Dialog open={metersOpen} onOpenChange={handleMetersModalOpenChange}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Contadores del socio</DialogTitle>
            <DialogDescription>
              {selectedUser
                ? `Gestion de contadores para ${selectedUser.nombre} ${selectedUser.apellido}.`
                : "Gestion de contadores por socio."}
            </DialogDescription>
          </DialogHeader>

          {isMetersLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 rounded-md border border-border bg-muted/20 p-4 text-sm md:grid-cols-3">
                <div>
                  <p className="text-muted-foreground">NIU</p>
                  <p className="font-semibold">{metersData?.niu ?? "-"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Contadores del usuario</p>
                  <p className="font-semibold">{metersData?.total ?? 0}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Activos</p>
                  <p className="font-semibold">{metersData?.totalActivos ?? 0}</p>
                </div>
              </div>

              <div className="rounded-md border border-border bg-background/80 p-3 text-sm text-muted-foreground">
                <p>
                  NIU es el numero unico del usuario en su tenant (no es por contador). Cada contador tiene su propio numero de contador.
                </p>
                <p className="mt-1">
                  Regla actual: {metersData?.permitirMultiplesContadores ? "multiples habilitados" : "solo un contador"}
                  {" "}(maximo: {metersData?.maximoContadoresPorUsuario ?? 1}).
                </p>
              </div>

              {excedeReglaActivos ? (
                <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-200">
                  <div className="flex items-start gap-2">
                    <TriangleAlert className="mt-0.5 size-4 shrink-0" />
                    <p>
                      Este socio tiene {metersData?.totalActivos ?? 0} contador(es) activo(s) y el maximo permitido actual es {maximoActivosPermitidos}. Debes desactivar al menos uno para cumplir la regla.
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="rounded-md border border-border overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead># Contador</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Fecha de creacion</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {metersData?.items.length ? (
                      metersData.items.map((meter) => (
                        <TableRow key={meter.id}>
                          <TableCell className="font-medium">{meter.numeroMedidor}</TableCell>
                          <TableCell>
                            <Badge variant={meter.activo ? "default" : "outline"}>
                              {meter.activo ? "Activo" : "Inactivo"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(meter.fechaCreacion).toLocaleDateString("es-SV")}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              size="sm"
                              variant={meter.activo ? "outline" : "default"}
                              onClick={() => void handleUpdateMeterStatus(meter.id, !meter.activo)}
                              disabled={isUpdatingMeterStatus === meter.id}
                            >
                              {isUpdatingMeterStatus === meter.id ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : meter.activo ? (
                                "Desactivar"
                              ) : (
                                "Activar"
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                          Aun no hay contadores asignados para este socio.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" className="rounded-full px-5" onClick={() => setMetersOpen(false)}>
              Cerrar
            </Button>
            <Button
              type="button"
              className="rounded-full px-5"
              onClick={() => void handleAssignMeter()}
              disabled={isMetersLoading || isAssigningMeter || !selectedUser || !(metersData?.puedeAgregarOtro ?? false)}
            >
              {isAssigningMeter ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Agregar contador
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PartnerDocumentsModal
        isOpen={documentsModalOpen}
        onOpenChange={handleDocumentsModalOpenChange}
        partnerId={selectedUser?.id ?? ""}
        partnerName={selectedUser ? `${selectedUser.nombre} ${selectedUser.apellido}` : ""}
        initialTab={documentsModalTab}
        onTabChange={handleDocumentsTabChange}
      />
    </div>
  );
}
