"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Clock3, Loader2, Plus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { showToast } from "@/lib/hooks/use-toast";
import { reunionesService } from "@/lib/services";
import type { CreateReunionRequestDto, ReunionListItemDto } from "@/lib/types";

function formatTime(value: string): string {
  return value.slice(0, 5);
}

function toApiTime(value: string): string {
  if (!value) {
    return value;
  }

  return value.length === 5 ? `${value}:00` : value;
}

function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function badgeVariant(estado: string): "default" | "secondary" | "outline" | "destructive" {
  switch (estado) {
    case "Programada":
      return "outline";
    case "EnCurso":
      return "secondary";
    case "Finalizada":
      return "default";
    case "Cancelada":
      return "destructive";
    default:
      return "outline";
  }
}

export function ReunionesPageClient() {
  const router = useRouter();
  const [items, setItems] = useState<ReunionListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    titulo: "",
    fechaReunion: new Date().toISOString().slice(0, 10),
    horaInicio: formatTime(new Date().toTimeString()),
    puntosTratar: "",
  });

  const loadItems = async () => {
    setLoading(true);
    try {
      setItems(await reunionesService.list());
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudieron cargar las reuniones.";
      showToast("error", message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadItems();
  }, []);

  const openCreateDialog = () => {
    const now = new Date();
    setForm({
      titulo: "",
      fechaReunion: now.toISOString().slice(0, 10),
      horaInicio: formatTime(now.toTimeString()),
      puntosTratar: "",
    });
    setCreateOpen(true);
  };

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault();

    const puntosTratar = splitLines(form.puntosTratar);
    if (!form.titulo.trim()) {
      showToast("error", "Debes indicar un titulo.");
      return;
    }

    if (puntosTratar.length === 0) {
      showToast("error", "Debes agregar al menos un punto a tratar.");
      return;
    }

    setSaving(true);
    try {
      const payload: CreateReunionRequestDto = {
        titulo: form.titulo.trim(),
        fechaReunion: form.fechaReunion,
        horaInicio: toApiTime(form.horaInicio),
        puntosTratar,
      };

      const created = await reunionesService.create(payload);
      showToast("success", "Reunion creada correctamente.");
      setCreateOpen(false);
      router.push(`/reuniones/${created.id}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo crear la reunion.";
      showToast("error", message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Reuniones</p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">Asambleas y actas</h1>
          <p className="text-sm text-muted-foreground">Programa reuniones, pasa lista a todos los socios y cierra con acuerdos y multas por ausencias.</p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="size-4" />
          Nueva reunion
        </Button>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="surface-panel">
          <CardHeader className="pb-3">
            <CardDescription>Programadas</CardDescription>
            <CardTitle className="text-3xl">{items.filter((item) => item.estado === "Programada").length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="surface-panel">
          <CardHeader className="pb-3">
            <CardDescription>En curso</CardDescription>
            <CardTitle className="text-3xl">{items.filter((item) => item.estado === "EnCurso").length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="surface-panel">
          <CardHeader className="pb-3">
            <CardDescription>Finalizadas</CardDescription>
            <CardTitle className="text-3xl">{items.filter((item) => item.estado === "Finalizada").length}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Listado de reuniones</CardTitle>
          <CardDescription>Revisa el estado, asistencia y resultado de cada convocatoria.</CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          {loading ? (
            <div className="py-14 text-center text-muted-foreground">
              <Loader2 className="mx-auto size-5 animate-spin" />
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-md border border-dashed border-border/70 bg-muted/30 py-14 text-center text-sm text-muted-foreground">
              No hay reuniones registradas.
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {items.map((item) => (
                <article key={item.id} className="rounded-xl border border-border bg-background p-4 shadow-sm transition-shadow hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={badgeVariant(item.estado)}>{item.estado}</Badge>
                        <span className="text-sm text-muted-foreground">{item.totalSocios} socios convocados</span>
                      </div>
                      <h2 className="text-lg font-semibold text-foreground">{item.titulo}</h2>
                    </div>
                    <div className="text-right text-xs text-muted-foreground">
                      <div className="inline-flex items-center gap-1">
                        <CalendarDays className="size-3.5" />
                        {item.fechaReunion}
                      </div>
                      <div className="inline-flex items-center gap-1">
                        <Clock3 className="size-3.5" />
                        {formatTime(item.horaInicio)}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg bg-muted/40 p-3">
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">Presentes</div>
                      <div className="mt-1 text-2xl font-semibold text-foreground">{item.totalPresentes}</div>
                    </div>
                    <div className="rounded-lg bg-muted/40 p-3">
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">Ausentes</div>
                      <div className="mt-1 text-2xl font-semibold text-foreground">{item.totalAusentes}</div>
                    </div>
                    <div className="rounded-lg bg-muted/40 p-3">
                      <div className="text-xs uppercase tracking-wide text-muted-foreground">Hora fin</div>
                      <div className="mt-1 text-2xl font-semibold text-foreground">{item.horaFin ? formatTime(item.horaFin) : "-"}</div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button asChild size="sm">
                      <Link href={`/reuniones/${item.id}`}>Ver detalle</Link>
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nueva reunion</DialogTitle>
            <DialogDescription>Define la convocatoria inicial con fecha, hora y puntos a tratar.</DialogDescription>
          </DialogHeader>

          <form className="grid gap-4" onSubmit={handleCreate}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label>Titulo</Label>
                <Input value={form.titulo} onChange={(event) => setForm((prev) => ({ ...prev, titulo: event.target.value }))} placeholder="Asamblea general ordinaria" />
              </div>
              <div className="space-y-2">
                <Label>Fecha</Label>
                <Input type="date" value={form.fechaReunion} onChange={(event) => setForm((prev) => ({ ...prev, fechaReunion: event.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Hora de inicio</Label>
                <Input type="time" value={form.horaInicio} onChange={(event) => setForm((prev) => ({ ...prev, horaInicio: event.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Puntos a tratar</Label>
              <Textarea rows={6} value={form.puntosTratar} onChange={(event) => setForm((prev) => ({ ...prev, puntosTratar: event.target.value }))} placeholder="1. Informe de tesoreria\n2. Nuevos acuerdos\n3. Varios" />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />} Crear reunion
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}