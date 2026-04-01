"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  Shield,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiClientError } from "@/lib/api/client";
import { showToast } from "@/lib/hooks/use-toast";
import { usersService } from "@/lib/services";
import type { UsersListResponseDto } from "@/lib/types";

const PAGE_SIZE = 20;

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "--";
  }

  return new Intl.DateTimeFormat("es-SV", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(date);
}

function sanitizeSearchInput(value: string): string {
  return value.replace(/\s+/g, " ").trimStart();
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

export function PartnersPageClient() {
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 350);

  const [currentPage, setCurrentPage] = useState(1);
  const [response, setResponse] = useState<UsersListResponseDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const users = response?.items ?? [];
  const total = response?.total ?? 0;
  const totalPages = response?.totalPages ?? 1;

  const filterLabel = useMemo(() => {
    if (!debouncedSearch.trim()) {
      return "Mostrando todos los usuarios del tenant";
    }

    return `Filtro aplicado: ${debouncedSearch.trim()}`;
  }, [debouncedSearch]);

  const loadUsers = async (page: number, forceRefresh = false) => {
    if (forceRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }

    setErrorMessage(null);

    try {
      const data = await usersService.list({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch,
      });

      setResponse(data);
    } catch (error: unknown) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "No fue posible cargar el listado de usuarios.";

      setErrorMessage(message);
      showToast("error", message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  useEffect(() => {
    void loadUsers(currentPage);
  }, [currentPage, debouncedSearch]);

  const handleRefresh = async () => {
    await loadUsers(currentPage, true);
    showToast("info", "Listado actualizado");
  };

  const handleNextPage = () => {
    if (response?.hasNext) {
      setCurrentPage((prev) => prev + 1);
    }
  };

  const handlePreviousPage = () => {
    if (response?.hasPrevious) {
      setCurrentPage((prev) => prev - 1);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="eyebrow">Socios y directiva</p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">Usuarios del tenant</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Consulta usuarios con paginacion optimizada y filtro por nombre o DUI desde un solo campo.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1.5">
            <Users className="size-3.5" />
            {total} usuario(s)
          </Badge>
          <Button type="button" variant="outline" onClick={handleRefresh} disabled={isLoading || isRefreshing}>
            {isRefreshing ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
            Recargar
          </Button>
        </div>
      </header>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Busqueda y paginacion</CardTitle>
          <CardDescription>
            Escribe nombre, apellido o DUI (con o sin guiones). Se cargan 20 registros por pagina para optimizar respuesta.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(sanitizeSearchInput(event.target.value))}
                placeholder="Buscar por nombre o DUI"
                className="pl-9"
              />
            </div>

            <div className="rounded-sm border border-border bg-muted/35 px-3 py-2 text-xs text-muted-foreground">
              {filterLabel}
            </div>
          </div>

          {errorMessage ? (
            <div className="rounded-sm border border-destructive/25 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errorMessage}
            </div>
          ) : null}

          <div className="rounded-md border border-border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>DUI</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Telefono</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Creado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      <div className="inline-flex items-center gap-2">
                        <Loader2 className="size-4 animate-spin" />
                        Cargando usuarios...
                      </div>
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No se encontraron usuarios con ese criterio.
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium text-foreground">
                        {user.nombre} {user.apellido}
                      </TableCell>
                      <TableCell>{user.dui}</TableCell>
                      <TableCell>{user.correo}</TableCell>
                      <TableCell>{user.telefono}</TableCell>
                      <TableCell>
                        <Badge variant={user.rol === "Administrador" ? "default" : "outline"} className="gap-1">
                          <Shield className="size-3" />
                          {user.rol}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(user.fechaCreacion)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Pagina {response?.page ?? 1} de {totalPages} · {total} resultado(s)
            </p>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handlePreviousPage}
                disabled={isLoading || !response?.hasPrevious}
              >
                <ChevronLeft className="size-4" />
                Anterior
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleNextPage}
                disabled={isLoading || !response?.hasNext}
              >
                Siguiente
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
