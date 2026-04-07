"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, Droplets, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";

import { ModeToggle } from "@/components/components/mode-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { showToast } from "@/lib/hooks/use-toast";
import { ApiClientError } from "@/lib/api/client";
import { authService } from "@/lib/services/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showBlockedDialog, setShowBlockedDialog] = useState(false);
  const [blockedMessage, setBlockedMessage] = useState("No puedes ingresar hasta que el administrador habilite la directiva.");
  const [errors, setErrors] = useState<{ correo?: string; password?: string }>({});

  const validateForm = () => {
    const newErrors: { correo?: string; password?: string } = {};

    if (!email) {
      newErrors.correo = "El correo electronico es requerido";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.correo = "Ingresa un correo electronico valido";
    }

    if (!password) {
      newErrors.password = "La contrasena es requerida";
    } else if (password.length < 6) {
      newErrors.password = "La contrasena debe tener al menos 6 caracteres";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!validateForm()) return;

    setIsLoading(true);

    try {
      await authService.login({ correo: email, password });
      showToast("success", "Bienvenido a Mizu");
      router.push("/dashboard");
    } catch (error: unknown) {
      if (error instanceof ApiClientError && error.code === "DIRECTIVA_NOT_ACTIVE") {
        setBlockedMessage(error.message || "No puedes ingresar hasta que el administrador habilite la directiva.");
        setShowBlockedDialog(true);
      } else {
        const err = error as { message?: string };
        showToast("error", err.message || "Credenciales incorrectas");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-shell min-h-screen">
      <div className="absolute right-4 top-4 z-20 md:right-6 md:top-6">
        <ModeToggle />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="surface-panel border-0">
            <CardContent className="flex h-full flex-col justify-between gap-8 p-7 sm:p-8">
              <div className="space-y-8">
                <div className="flex items-center gap-4">
                  <div className="brand-gradient flex size-14 items-center justify-center rounded-[1.35rem] shadow-lg shadow-primary/20">
                    <Droplets className="size-6 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="eyebrow">Mizu platform</p>
                    <h1 className="text-2xl font-semibold tracking-[-0.04em] text-foreground">
                      Operacion hidrica con criterio.
                    </h1>
                  </div>
                </div>

                <div className="space-y-4">
                  <Badge variant="outline" className="border-primary/20 bg-primary/10 text-primary">
                    Control operativo centralizado
                  </Badge>
                  <p className="max-w-2xl text-3xl font-semibold tracking-[-0.05em] text-foreground md:text-4xl">
                    Supervisa proyectos, sensores y alertas desde un entorno mas limpio y confiable.
                  </p>
                  <p className="max-w-xl text-base leading-7 text-muted-foreground">
                    Mizu concentra la operacion diaria en una interfaz sobria, clara y pensada para trabajar durante horas sin fatiga visual.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="surface-muted rounded-2xl p-4">
                  <p className="eyebrow">Sensores</p>
                  <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground">156</p>
                  <p className="mt-1 text-sm text-muted-foreground">en linea hoy</p>
                </div>
                <div className="surface-muted rounded-2xl p-4">
                  <p className="eyebrow">Alertas</p>
                  <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground">3</p>
                  <p className="mt-1 text-sm text-muted-foreground">pendientes de revisar</p>
                </div>
                <div className="surface-muted rounded-2xl p-4">
                  <p className="eyebrow">Cobertura</p>
                  <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-foreground">99.2%</p>
                  <p className="mt-1 text-sm text-muted-foreground">servicio estable</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="surface-panel-strong border-0">
            <CardHeader className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <Badge variant="outline" className="gap-1.5 border-primary/20 bg-primary/10 text-primary">
                  <ShieldCheck className="size-3.5" />
                  Acceso seguro
                </Badge>
              </div>
              <div className="space-y-2">
                <CardTitle className="text-2xl">Iniciar sesion</CardTitle>
                <CardDescription>
                  Ingresa tus credenciales para entrar al panel operativo.
                </CardDescription>
              </div>
            </CardHeader>

            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email">Correo electronico</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="correo@empresa.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className={errors.correo ? "border-destructive focus-visible:ring-destructive/20" : ""}
                    disabled={isLoading}
                  />
                  {errors.correo ? <p className="text-sm text-destructive">{errors.correo}</p> : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">Contrasena</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Ingresa tu contrasena"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      className={errors.password ? "border-destructive pr-11 focus-visible:ring-destructive/20" : "pr-11"}
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {errors.password ? <p className="text-sm text-destructive">{errors.password}</p> : null}
                </div>

                <div className="rounded-2xl border border-border/70 bg-background/45 p-4">
                  <div className="flex items-start gap-3">
                    <div className="metric-icon size-10 shrink-0">
                      <Activity className="size-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Acceso preparado para equipos de operacion</p>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        El tema claro y oscuro mantienen el mismo acento verde para lectura consistente en todas las vistas.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="flex flex-col items-stretch gap-4">
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Ingresando...
                    </>
                  ) : (
                    "Entrar al sistema"
                  )}
                </Button>

                <p className="text-center text-sm text-muted-foreground">
                  Aun no tienes cuenta?{" "}
                  <Link href="/register" className="link-brand font-medium">
                    Crear organizacion
                  </Link>
                </p>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>

      <AlertDialog open={showBlockedDialog} onOpenChange={setShowBlockedDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Acceso no disponible</AlertDialogTitle>
            <AlertDialogDescription>
              {blockedMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowBlockedDialog(false)}>Entendido</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
