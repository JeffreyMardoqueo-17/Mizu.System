"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { showToast } from "@/lib/hooks/use-toast";
import { usersAdminService } from "@/lib/services";
import type { AdminUserDetailDto } from "@/lib/types";

export default function UserDetailPage() {
  const { userId } = useParams<{ userId: string }>();
  const [user, setUser] = useState<AdminUserDetailDto | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setUser(await usersAdminService.getById(userId));
      } catch (error) {
        const message = error instanceof Error ? error.message : "No se pudo cargar el usuario.";
        showToast("error", message);
      }
    };

    void load();
  }, [userId]);

  if (!user) {
    return <p className="text-sm text-muted-foreground">Cargando usuario...</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="border-b border-border pb-4">
        <p className="eyebrow">Usuarios</p>
        <h1 className="mt-1 text-2xl font-semibold text-foreground">{user.nombre} {user.apellido}</h1>
      </header>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Detalle de usuario</CardTitle>
          <CardDescription>Gestion de datos personales y estado. Los roles se administran solo en directivas.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-5 text-sm">
          <p><strong>DUI:</strong> {user.dui}</p>
          <p><strong>Correo:</strong> {user.correo}</p>
          <p><strong>Telefono:</strong> {user.telefono}</p>
          <p><strong>Direccion:</strong> {user.direccion}</p>
          <div className="flex items-center gap-2">
            <Badge variant={user.activo ? "default" : "outline"}>{user.activo ? "Activo" : "Inactivo"}</Badge>
            {user.mustChangePassword ? <Badge variant="outline">Debe cambiar contraseña</Badge> : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
