"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CheckCircle2, Clock3, Loader2, Play, Save, ShieldAlert, History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { showToast } from "@/lib/hooks/use-toast";
import { reunionesService } from "@/lib/services";
import type {
  ReunionAttendanceDto,
  ReunionDetailDto,
  UpdateReunionAcuerdosRequestDto,
  UpdateReunionAsistenciaItemDto,
  UpdateReunionRequestDto,
} from "@/lib/types";

type AttendanceDraftItem = UpdateReunionAsistenciaItemDto & {
  nombreCompleto: string;
  dui: string;
  rol: string;
};

function formatTime(value?: string | null): string {
  return value ? value.slice(0, 5) : "-";
}

function toApiTime(value: string): string {
  if (!value || value === "-") {
    return "";
  }

  return value.length === 5 ? `${value}:00` : value;
}

function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function joinLines(values: string[]): string {
  return values.join("\n");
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

function toAttendanceDraft(items: ReunionAttendanceDto[]): AttendanceDraftItem[] {
  return items.map((item) => ({
    usuarioId: item.usuarioId,
    asistio: item.asistio,
    observacion: item.observacion ?? "",
    nombreCompleto: item.nombreCompleto,
    dui: item.dui,
    rol: item.rol,
  }));
}

export function ReunionDetailClient() {
  const params = useParams<{ reunionId: string }>();
  const reunionId = params.reunionId;

  const [detail, setDetail] = useState<ReunionDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingBasic, setSavingBasic] = useState(false);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [savingAcuerdos, setSavingAcuerdos] = useState(false);
  const [starting, setStarting] = useState(false);
  const [finalizing, setFinalizing] = useState(false);
  const [attendanceDraft, setAttendanceDraft] = useState<AttendanceDraftItem[]>([]);
  const [attendanceSearch, setAttendanceSearch] = useState("");
  const [onlyPending, setOnlyPending] = useState(true);
  const [basicForm, setBasicForm] = useState({
    titulo: "",
    fechaReunion: "",
    horaInicio: "",
    horaFin: "",
    puntosTratar: "",
  });
  const [acuerdosText, setAcuerdosText] = useState("");
  const [notasSecretaria, setNotasSecretaria] = useState("");
  const [finalHour, setFinalHour] = useState(new Date().toTimeString().slice(0, 5));

  const loadDetail = async () => {
    setLoading(true);
    try {
      const response = await reunionesService.getById(reunionId);
      setDetail(response);
      setBasicForm({
        titulo: response.titulo,
        fechaReunion: response.fechaReunion,
        horaInicio: formatTime(response.horaInicio),
        horaFin: formatTime(response.horaFin),
        puntosTratar: joinLines(response.puntosTratar),
      });
      setAttendanceDraft(toAttendanceDraft(response.asistencia));
      setAcuerdosText(joinLines(response.acuerdos));
      setNotasSecretaria(response.notasSecretaria ?? "");
      setFinalHour(new Date().toTimeString().slice(0, 5));
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo cargar la reunion.";
      showToast("error", message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDetail();
  }, [reunionId]);

  const isFinalized = detail?.estado === "Finalizada";
  const isEditable = !isFinalized;
  const startAt = detail
    ? new Date(`${detail.fechaReunion}T${toApiTime(formatTime(detail.horaInicio))}`)
    : null;
  const canOperateAttendance = !!detail && !isFinalized && !!startAt && new Date() >= startAt;

  const attendanceFiltered = attendanceDraft.filter((item) => {
    const search = attendanceSearch.trim().toLowerCase();
    const matchesSearch =
      !search
      || item.nombreCompleto.toLowerCase().includes(search)
      || item.dui.toLowerCase().includes(search)
      || item.rol.toLowerCase().includes(search);
    const matchesPending = !onlyPending || !item.asistio;
    return matchesSearch && matchesPending;
  });

  const totalPresentes = attendanceDraft.filter((item) => item.asistio).length;
  const totalPendientes = attendanceDraft.length - totalPresentes;

  const handleSaveBasic = async (event: FormEvent) => {
    event.preventDefault();
    if (!detail) {
      return;
    }

    const puntosTratar = splitLines(basicForm.puntosTratar);
    if (puntosTratar.length === 0) {
      showToast("error", "Debes indicar al menos un punto a tratar.");
      return;
    }

    setSavingBasic(true);
    try {
      const payload: UpdateReunionRequestDto = {
        titulo: basicForm.titulo.trim(),
        fechaReunion: basicForm.fechaReunion,
        horaInicio: toApiTime(basicForm.horaInicio),
        horaFin: toApiTime(basicForm.horaFin) || null,
        puntosTratar,
      };

      const updated = await reunionesService.update(detail.id, payload);
      setDetail(updated);
      setBasicForm({
        titulo: updated.titulo,
        fechaReunion: updated.fechaReunion,
        horaInicio: formatTime(updated.horaInicio),
        horaFin: formatTime(updated.horaFin),
        puntosTratar: joinLines(updated.puntosTratar),
      });
      showToast("success", "Datos generales actualizados.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo actualizar la reunion.";
      showToast("error", message);
    } finally {
      setSavingBasic(false);
    }
  };

  const handleStart = async () => {
    if (!detail) {
      return;
    }

    setStarting(true);
    try {
      const updated = await reunionesService.start(detail.id);
      setDetail(updated);
      showToast("success", "Reunion iniciada.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo iniciar la reunion.";
      showToast("error", message);
    } finally {
      setStarting(false);
    }
  };

  const handleSaveAttendance = async () => {
    if (!detail) {
      return;
    }

    setSavingAttendance(true);
    try {
      const updated = await reunionesService.updateAttendance(detail.id, {
        asistencias: attendanceDraft.map((item) => ({
          usuarioId: item.usuarioId,
          asistio: item.asistio,
          observacion: item.observacion?.trim() || null,
        })),
      });

      setDetail(updated);
      setAttendanceDraft(toAttendanceDraft(updated.asistencia));
      showToast("success", "Asistencia guardada.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo guardar la asistencia.";
      showToast("error", message);
    } finally {
      setSavingAttendance(false);
    }
  };

  const handleSaveAcuerdos = async () => {
    if (!detail) {
      return;
    }

    setSavingAcuerdos(true);
    try {
      const payload: UpdateReunionAcuerdosRequestDto = {
        acuerdos: splitLines(acuerdosText),
        notasSecretaria: notasSecretaria.trim() || null,
      };

      const updated = await reunionesService.updateAcuerdos(detail.id, payload);
      setDetail(updated);
      setAcuerdosText(joinLines(updated.acuerdos));
      setNotasSecretaria(updated.notasSecretaria ?? "");
      showToast("success", "Acuerdos actualizados.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudieron guardar los acuerdos.";
      showToast("error", message);
    } finally {
      setSavingAcuerdos(false);
    }
  };

  const handleFinalize = async () => {
    if (!detail) {
      return;
    }

    setFinalizing(true);
    try {
      const updated = await reunionesService.finalize(detail.id, { horaFin: toApiTime(finalHour) || null });
      setDetail(updated);
      showToast("success", "Reunion finalizada y multas generadas para ausentes.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo finalizar la reunion.";
      showToast("error", message);
    } finally {
      setFinalizing(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        <Loader2 className="mx-auto size-5 animate-spin" />
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">No se encontro la reunion solicitada.</p>
        <Button asChild variant="outline">
          <Link href="/reuniones">Volver al listado</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Reuniones</p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">{detail.titulo}</h1>
          <p className="text-sm text-muted-foreground">
            {detail.fechaReunion} · {formatTime(detail.horaInicio)}
            {detail.horaFin ? ` - ${formatTime(detail.horaFin)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={badgeVariant(detail.estado)}>{detail.estado}</Badge>
          <Button asChild variant="outline">
            <Link href="/reuniones">Volver al listado</Link>
          </Button>
        </div>
      </header>

      {!isFinalized ? (
        <Card className="surface-panel">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Datos generales</CardTitle>
            <CardDescription>La reunion puede editarse mientras siga programada o en curso.</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <form className="grid gap-4" onSubmit={handleSaveBasic}>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Titulo</Label>
                  <Input value={basicForm.titulo} onChange={(event) => setBasicForm((prev) => ({ ...prev, titulo: event.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Fecha</Label>
                  <Input type="date" value={basicForm.fechaReunion} onChange={(event) => setBasicForm((prev) => ({ ...prev, fechaReunion: event.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Hora de inicio</Label>
                  <Input type="time" value={basicForm.horaInicio} onChange={(event) => setBasicForm((prev) => ({ ...prev, horaInicio: event.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Hora de fin</Label>
                  <Input type="time" value={basicForm.horaFin} onChange={(event) => setBasicForm((prev) => ({ ...prev, horaFin: event.target.value }))} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Puntos a tratar</Label>
                <Textarea rows={5} value={basicForm.puntosTratar} onChange={(event) => setBasicForm((prev) => ({ ...prev, puntosTratar: event.target.value }))} />
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={savingBasic}>
                  {savingBasic ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Guardar cambios
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <Card className="surface-panel">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Asistencia</CardTitle>
            <CardDescription>Pasa lista de todos los usuarios activos. Por defecto solo se muestran pendientes para marcar rapido a quienes llegaron.</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            {!canOperateAttendance ? (
              <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800">
                El pase de lista y el cierre se habilitan cuando llega la fecha y hora de inicio programadas.
              </div>
            ) : null}

            <div className="mb-4 grid gap-3 md:grid-cols-[1fr_auto_auto] md:items-end">
              <div className="space-y-2">
                <Label>Buscar participante</Label>
                <Input
                  value={attendanceSearch}
                  onChange={(event) => setAttendanceSearch(event.target.value)}
                  placeholder="Buscar por nombre, DUI o rol"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={onlyPending}
                  onChange={(event) => setOnlyPending(event.target.checked)}
                  className="size-4 rounded border-border"
                />
                Mostrar solo pendientes
              </label>
              <div className="text-sm text-muted-foreground">
                Presentes: <span className="font-medium text-foreground">{totalPresentes}</span> · Pendientes: <span className="font-medium text-foreground">{totalPendientes}</span>
              </div>
            </div>

            <div className="overflow-hidden rounded-md border border-border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Participante</TableHead>
                    <TableHead>Rol</TableHead>
                    <TableHead>Asistio</TableHead>
                    <TableHead>Observacion</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attendanceFiltered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="h-16 text-center text-muted-foreground">
                        No hay resultados para el filtro actual.
                      </TableCell>
                    </TableRow>
                  ) : (
                    attendanceFiltered.map((item) => {
                      const index = attendanceDraft.findIndex((row) => row.usuarioId === item.usuarioId);
                      return (
                      <TableRow key={item.usuarioId}>
                        <TableCell>
                          <div className="space-y-0.5">
                            <div className="font-medium text-foreground">{item.nombreCompleto}</div>
                            <div className="text-xs text-muted-foreground">{item.dui}</div>
                          </div>
                        </TableCell>
                        <TableCell>{item.rol}</TableCell>
                        <TableCell>
                          <label className="inline-flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={item.asistio}
                              disabled={!canOperateAttendance}
                              onChange={(event) => {
                                const nextValue = event.target.checked;
                                setAttendanceDraft((current) => {
                                  const next = [...current];
                                  next[index] = { ...next[index], asistio: nextValue };
                                  return next;
                                });
                              }}
                              className="size-4 rounded border-border"
                            />
                            Presente
                          </label>
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.observacion}
                            disabled={!canOperateAttendance}
                            onChange={(event) => {
                              const nextValue = event.target.value;
                              setAttendanceDraft((current) => {
                                const next = [...current];
                                next[index] = { ...next[index], observacion: nextValue };
                                return next;
                              });
                            }}
                            placeholder="Observacion opcional"
                          />
                        </TableCell>
                      </TableRow>
                    );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="mt-4 flex justify-end">
              <Button onClick={handleSaveAttendance} disabled={savingAttendance || !canOperateAttendance}>
                {savingAttendance ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />} Guardar asistencia
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="surface-panel">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle>Control de reunion</CardTitle>
              <CardDescription>Inicia la reunion, registra acuerdos y cierra con la hora final.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                <div className="inline-flex items-center gap-2 text-foreground">
                  <ShieldAlert className="size-4" />
                  Cuando la reunion se finaliza, ya no se permite editar nada.
                </div>
              </div>

              <div className="space-y-2">
                <Label>Hora de cierre</Label>
                <Input type="time" value={finalHour} onChange={(event) => setFinalHour(event.target.value)} disabled={isFinalized} />
              </div>

              <div className="flex flex-wrap gap-2">
                <Button onClick={handleStart} disabled={starting || detail.estado !== "Programada" || !canOperateAttendance}>
                  {starting ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Iniciar reunion
                </Button>
                <Button onClick={handleFinalize} variant="secondary" disabled={finalizing || !canOperateAttendance || detail.estado === "Programada"}>
                  {finalizing ? <Loader2 className="size-4 animate-spin" /> : <Clock3 className="size-4" />} Finalizar reunion
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="surface-panel">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle>Acuerdos y secretaria</CardTitle>
              <CardDescription>Registra lo aprobado por la directiva durante la sesion.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="space-y-2">
                <Label>Acuerdos tomados</Label>
                <Textarea rows={6} value={acuerdosText} onChange={(event) => setAcuerdosText(event.target.value)} disabled={isFinalized} placeholder="1. Se aprueba...\n2. Se autoriza..." />
              </div>
              <div className="space-y-2">
                <Label>Notas de secretaria</Label>
                <Textarea rows={4} value={notasSecretaria} onChange={(event) => setNotasSecretaria(event.target.value)} disabled={isFinalized} placeholder="Detalle de incidencias, quorum, observaciones y seguimiento." />
              </div>
              <div className="flex justify-end">
                <Button onClick={handleSaveAcuerdos} disabled={savingAcuerdos || isFinalized}>
                  {savingAcuerdos ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Guardar acuerdos
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle className="inline-flex items-center gap-2">
            <History className="size-4" /> Historial
          </CardTitle>
          <CardDescription>Eventos de la reunion, estados y acciones registradas.</CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          {detail.historial.length === 0 ? (
            <p className="text-sm text-muted-foreground">Todavia no hay eventos registrados.</p>
          ) : (
            <div className="space-y-3">
              {detail.historial.map((item) => (
                <div key={item.id} className="rounded-xl border border-border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-medium text-foreground">{item.evento}</div>
                    <div className="text-xs text-muted-foreground">{item.fechaCreacion}</div>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{item.descripcion}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}