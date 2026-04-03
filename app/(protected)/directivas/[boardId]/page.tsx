"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AlertTriangle, Loader2, Play, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { boardsService, usersAdminService } from "@/lib/services";
import { showToast } from "@/lib/hooks/use-toast";
import type { AdminUserListItemDto, BoardDetailDto } from "@/lib/types";

const roles = [
  "Presidente",
  "Vicepresidente",
  "Secretario",
  "Prosecretario",
  "Tesorero",
  "Protesorero",
  "Vocal 1",
  "Vocal 2",
  "Vocal 3",
  "Vocal 4",
  "Sindico",
  "Administrador",
];

export default function BoardDetailPage() {
  const params = useParams<{ boardId: string }>();
  const boardId = params.boardId;

  const [board, setBoard] = useState<BoardDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<AdminUserListItemDto[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedRol, setSelectedRol] = useState("Presidente");
  const [adding, setAdding] = useState(false);
  const [activating, setActivating] = useState(false);
  const isExpired = board ? new Date(board.fechaFin) < new Date(new Date().toISOString().slice(0, 10)) : false;

  const loadBoard = async () => {
    setLoading(true);
    try {
      const data = await boardsService.getById(boardId);
      setBoard(data);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo cargar la directiva.";
      showToast("error", message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBoard();
  }, [boardId]);

  const handleSearch = async () => {
    try {
      const response = await usersAdminService.list({ page: 1, pageSize: 20, nombre: search, dui: search, estado: true });
      setResults(response.items.filter((u) => u.rol?.toLowerCase() === "socio"));
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo buscar socios.";
      showToast("error", message);
    }
  };

  const handleAddMember = async () => {
    if (!selectedUserId) {
      showToast("warning", "Selecciona un socio para agregar.");
      return;
    }

    setAdding(true);
    try {
      const updated = await boardsService.addMember(boardId, { usuarioId: selectedUserId, rol: selectedRol });
      setBoard(updated);
      showToast("success", "Miembro agregado. Se genero y envio su contraseña de acceso por correo.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo agregar el miembro.";
      showToast("error", message);
    } finally {
      setAdding(false);
    }
  };

  const handleActivate = async () => {
    setActivating(true);
    try {
      const activated = await boardsService.activate(boardId);
      showToast("success", `Directiva activada: ${activated.estado}. Se enviaron credenciales de acceso a los miembros.`);
      await loadBoard();
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo activar la directiva.";
      showToast("error", message);
    } finally {
      setActivating(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <Loader2 className="mx-auto size-5 animate-spin" />
      </div>
    );
  }

  if (!board) {
    return <p className="text-sm text-muted-foreground">No se encontro la directiva solicitada.</p>;
  }

  return (
    <div className="space-y-6">
      <header className="border-b border-border pb-4">
        <p className="eyebrow">Directiva</p>
        <h1 className="mt-1 text-2xl font-semibold text-foreground">{board.nombre}</h1>
        <p className="text-sm text-muted-foreground">{board.fechaInicio} - {board.fechaFin}</p>
        {isExpired ? <p className="mt-2 text-sm text-amber-700">Periodo vencido: esta directiva sigue vigente hasta activar otra.</p> : null}
      </header>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Estado y transicion</CardTitle>
          <CardDescription>Solo puede existir una directiva activa por tenant.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="flex items-center gap-2">
            <Badge variant={board.estado === "Activa" ? "default" : "outline"}>{board.estado}</Badge>
            {board.fechaTransicion ? <span className="text-sm text-muted-foreground">Transicion: {board.fechaTransicion}</span> : null}
          </div>

          <div className="rounded-sm border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800">
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4" />
              Activar esta directiva desactivara la vigente y regresara miembros anteriores a rol Socio.
            </div>
          </div>

          <Button type="button" onClick={handleActivate} disabled={activating || board.estado === "Activa"}>
            {activating ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Activar directiva
          </Button>
        </CardContent>
      </Card>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Asignacion de miembros y roles</CardTitle>
          <CardDescription>Selecciona un socio y luego el rol que tendra en esta directiva.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
            <div className="space-y-2">
              <Label>Buscar socio (DUI o nombre)</Label>
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ej: 012345678 o Jeffrey" />
            </div>
            <Button type="button" variant="outline" onClick={handleSearch}>Buscar</Button>
            <select value={selectedUserId} onChange={(e) => setSelectedUserId(e.target.value)} className="h-9 rounded-sm border border-input bg-background px-2 text-sm">
              <option value="">Paso 1: seleccionar socio</option>
              {results.map((user) => (
                <option key={user.id} value={user.id}>{user.nombre} {user.apellido} - {user.dui}</option>
              ))}
            </select>
            <select value={selectedRol} onChange={(e) => setSelectedRol(e.target.value)} className="h-9 rounded-sm border border-input bg-background px-2 text-sm">
              <option value={selectedRol}>Paso 2: seleccionar rol</option>
              {roles.map((rol) => (
                <option key={rol} value={rol}>{rol}</option>
              ))}
            </select>
          </div>

          <Button type="button" onClick={handleAddMember} disabled={adding}>
            {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Agregar participante
          </Button>

          <p className="text-xs text-muted-foreground">
            Al asignar un socio a la directiva se le envian sus credenciales de acceso por correo. La contraseña queda activa para todo el periodo de la directiva.
          </p>

          <div className="rounded-md border border-border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Socio</TableHead>
                  <TableHead>DUI</TableHead>
                  <TableHead>Rol</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {board.miembros.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="h-16 text-center text-muted-foreground">Aun no hay miembros en esta directiva.</TableCell>
                  </TableRow>
                ) : (
                  board.miembros.map((member) => (
                    <TableRow key={member.usuarioId}>
                      <TableCell>{member.nombreCompleto}</TableCell>
                      <TableCell>{member.dui}</TableCell>
                      <TableCell><Badge variant="outline">{member.rol}</Badge></TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm"><Link href={`/directivas/${boardId}/miembros`}>Ver miembros</Link></Button>
            <Button asChild variant="ghost" size="sm"><Link href={`/directivas/${boardId}/historial`}>Ver historial</Link></Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
