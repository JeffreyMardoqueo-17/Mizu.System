"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { showToast } from "@/lib/hooks/use-toast";
import { authService } from "@/lib/services/auth";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (newPassword.length < 8) {
      showToast("warning", "La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (newPassword !== confirmPassword) {
      showToast("warning", "La confirmacion no coincide con la contraseña.");
      return;
    }

    setIsSaving(true);
    try {
      await authService.changeTemporaryPassword(newPassword);
      showToast("success", "Contraseña actualizada correctamente.");
      router.replace("/dashboard");
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "No fue posible actualizar la contraseña.";
      showToast("error", message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl py-10">
      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <Badge variant="outline" className="w-fit gap-1.5">
            <ShieldAlert className="size-3.5" />
            Seguridad requerida
          </Badge>
          <CardTitle className="mt-3">Cambiar contraseña temporal</CardTitle>
          <CardDescription>
            Debes actualizar tu contraseña temporal para continuar usando los modulos del sistema.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">Nueva contraseña</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder="Minimo 8 caracteres"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirmar contraseña</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repite la nueva contraseña"
              />
            </div>

            <Button type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
              Guardar contraseña
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
