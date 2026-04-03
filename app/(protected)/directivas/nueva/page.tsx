"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService, boardsService } from "@/lib/services";
import { showToast } from "@/lib/hooks/use-toast";

export default function NuevaDirectivaPage() {
  const router = useRouter();
  const user = authService.getUser();

  const [nombre, setNombre] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user?.id) {
      showToast("error", "No se encontro usuario autenticado.");
      return;
    }

    setIsSaving(true);
    try {
      const created = await boardsService.create({
        nombre,
        fechaInicio,
        fechaFin,
        administradorResponsableId: user.id,
      });

      showToast("success", "Directiva creada correctamente.");
      router.replace(`/directivas/${created.id}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo crear la directiva.";
      showToast("error", message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="border-b border-border pb-4">
        <p className="eyebrow">Directivas</p>
        <h1 className="mt-1 text-2xl font-semibold text-foreground">Nueva directiva</h1>
      </header>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Datos del periodo</CardTitle>
          <CardDescription>Define el periodo administrativo para la nueva junta directiva.</CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre</Label>
              <Input id="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="fechaInicio">Fecha inicio</Label>
                <Input id="fechaInicio" type="date" value={fechaInicio} onChange={(e) => setFechaInicio(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fechaFin">Fecha fin</Label>
                <Input id="fechaFin" type="date" value={fechaFin} onChange={(e) => setFechaFin(e.target.value)} required />
              </div>
            </div>

            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Crear directiva
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
