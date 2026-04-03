"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarRange, Eye, Loader2, Pencil, Plus, Save } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { showToast } from "@/lib/hooks/use-toast";
import { authService, boardsService } from "@/lib/services";
import type { BoardDetailDto, BoardListItemDto } from "@/lib/types";

function isBoardExpired(fechaFin: string): boolean {
  const end = new Date(fechaFin);
  const today = new Date(new Date().toISOString().slice(0, 10));
  return end < today;
}

export default function DirectivasPage() {
  const user = authService.getUser();
  const [boards, setBoards] = useState<BoardListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);

  const [selectedBoard, setSelectedBoard] = useState<BoardDetailDto | null>(null);
  const [form, setForm] = useState({ nombre: "", fechaInicio: "", fechaFin: "" });

  const loadBoards = async () => {
    try {
      const response = await boardsService.list();
      setBoards(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No fue posible cargar directivas.";
      showToast("error", message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBoards();
  }, []);

  const openCreateDialog = () => {
    const today = new Date();
    const nextYear = new Date(today);
    nextYear.setFullYear(nextYear.getFullYear() + 1);

    setForm({
      nombre: "",
      fechaInicio: today.toISOString().slice(0, 10),
      fechaFin: nextYear.toISOString().slice(0, 10),
    });
    setCreateOpen(true);
  };

  const openViewDialog = async (boardId: string) => {
    try {
      const detail = await boardsService.getById(boardId);
      setSelectedBoard(detail);
      setViewOpen(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo cargar el detalle de la directiva.";
      showToast("error", message);
    }
  };

  const openEditDialog = async (boardId: string) => {
    try {
      const detail = await boardsService.getById(boardId);
      setSelectedBoard(detail);
      setForm({
        nombre: detail.nombre,
        fechaInicio: detail.fechaInicio,
        fechaFin: detail.fechaFin,
      });
      setEditOpen(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo cargar la directiva para editar.";
      showToast("error", message);
    }
  };

  const validatePeriod = (): boolean => {
    if (!form.fechaInicio || !form.fechaFin) {
      showToast("error", "Debes indicar fecha de inicio y fin.");
      return false;
    }

    if (form.fechaFin <= form.fechaInicio) {
      showToast("error", "La fecha fin debe ser mayor a la fecha inicio.");
      return false;
    }

    return true;
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user?.id) {
      showToast("error", "No se encontro usuario autenticado.");
      return;
    }

    if (!validatePeriod()) {
      return;
    }

    setSaving(true);
    try {
      await boardsService.create({
        nombre: form.nombre.trim(),
        fechaInicio: form.fechaInicio,
        fechaFin: form.fechaFin,
        administradorResponsableId: user.id,
      });

      showToast("success", "Directiva creada correctamente.");
      setCreateOpen(false);
      setLoading(true);
      await loadBoards();
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo crear la directiva.";
      showToast("error", message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedBoard) {
      return;
    }

    if (!validatePeriod()) {
      return;
    }

    setSaving(true);
    try {
      await boardsService.update(selectedBoard.id, {
        nombre: form.nombre.trim(),
        fechaInicio: form.fechaInicio,
        fechaFin: form.fechaFin,
        administradorResponsableId: selectedBoard.administradorResponsableId,
      });

      showToast("success", "Directiva actualizada correctamente.");
      setEditOpen(false);
      setLoading(true);
      await loadBoards();
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo actualizar la directiva.";
      showToast("error", message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Directivas</p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">Periodos administrativos</h1>
          <p className="text-sm text-muted-foreground">Gestiona periodos, estado y trazabilidad de juntas directivas.</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="size-4" />
          Nueva directiva
        </Button>
      </header>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Listado</CardTitle>
          <CardDescription>Selecciona una directiva para gestionar miembros, historial y activacion.</CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="rounded-md border border-border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-20 text-center text-muted-foreground">
                      <Loader2 className="mx-auto size-4 animate-spin" />
                    </TableCell>
                  </TableRow>
                ) : boards.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="h-20 text-center text-muted-foreground">
                      No hay directivas registradas.
                    </TableCell>
                  </TableRow>
                ) : (
                  boards.map((board) => (
                    <TableRow key={board.id}>
                      <TableCell className="font-medium">{board.nombre}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                          <CalendarRange className="size-3.5" />
                          {board.fechaInicio} - {board.fechaFin}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant={board.estado === "Activa" ? "default" : "outline"}>{board.estado}</Badge>
                          {isBoardExpired(board.fechaFin) ? <Badge variant="secondary">Vencida</Badge> : null}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button asChild size="sm" className="rounded-full px-4">
                            <Link href={`/directivas/${board.id}`}>Gestionar miembros</Link>
                          </Button>
                          <Button asChild size="sm" variant="ghost" className="rounded-full px-4">
                            <Link href={`/directivas/${board.id}/historial`}>Historial</Link>
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-full px-4" onClick={() => void openViewDialog(board.id)}>
                            <Eye className="size-4" /> Ver mas
                          </Button>
                          <Button size="sm" variant="secondary" className="rounded-full px-4" onClick={() => void openEditDialog(board.id)}>
                            <Pencil className="size-4" /> Editar
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Crear directiva</DialogTitle>
            <DialogDescription>Registra el periodo administrativo en estado borrador.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleCreate}>
            <div className="space-y-2">
              <Label htmlFor="board-nombre">Nombre</Label>
              <Input id="board-nombre" required value={form.nombre} onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="board-inicio">Fecha inicio</Label>
                <Input id="board-inicio" type="date" required value={form.fechaInicio} onChange={(e) => setForm((p) => ({ ...p, fechaInicio: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="board-fin">Fecha fin</Label>
                <Input id="board-fin" type="date" required value={form.fechaFin} onChange={(e) => setForm((p) => ({ ...p, fechaFin: e.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Crear
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Detalle de directiva</DialogTitle>
            <DialogDescription>Resumen del periodo y miembros asignados.</DialogDescription>
          </DialogHeader>
          {selectedBoard ? (
            <div className="space-y-3 text-sm">
              <p><strong>Nombre:</strong> {selectedBoard.nombre}</p>
              <p><strong>Slug:</strong> {selectedBoard.slug}</p>
              <p><strong>Periodo:</strong> {selectedBoard.fechaInicio} - {selectedBoard.fechaFin}</p>
              <div className="flex items-center gap-2">
                <Badge variant={selectedBoard.estado === "Activa" ? "default" : "outline"}>{selectedBoard.estado}</Badge>
                <Badge variant="outline">{selectedBoard.miembros.length} miembro(s)</Badge>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setViewOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Editar directiva</DialogTitle>
            <DialogDescription>Actualiza el nombre o periodo de la directiva.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={handleUpdate}>
            <div className="space-y-2">
              <Label htmlFor="edit-board-nombre">Nombre</Label>
              <Input id="edit-board-nombre" required value={form.nombre} onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-board-inicio">Fecha inicio</Label>
                <Input id="edit-board-inicio" type="date" required value={form.fechaInicio} onChange={(e) => setForm((p) => ({ ...p, fechaInicio: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-board-fin">Fecha fin</Label>
                <Input id="edit-board-fin" type="date" required value={form.fechaFin} onChange={(e) => setForm((p) => ({ ...p, fechaFin: e.target.value }))} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Pencil className="size-4" />} Guardar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
