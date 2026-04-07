"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Droplets,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from "lucide-react";

import { ModeToggle } from "@/components/components/mode-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { showToast } from "@/lib/hooks/use-toast";
import { authService } from "@/lib/services/auth";

interface RegisterFormData {
  tenantName: string;
  tenantAddress: string;
  nombre: string;
  apellido: string;
  dui: string;
  correo: string;
  telefono: string;
  direccion: string;
  password: string;
  confirmPassword: string;
}

interface RegisterErrors {
  tenantName?: string;
  tenantAddress?: string;
  nombre?: string;
  apellido?: string;
  dui?: string;
  correo?: string;
  telefono?: string;
  direccion?: string;
  password?: string;
  confirmPassword?: string;
}

const steps = [
  { number: 1, title: "Organizacion", description: "Datos del tenant" },
  { number: 2, title: "Administrador", description: "Perfil principal" },
];

const COUNTRY_CODE = "+503";
const GMAIL_SUFFIX = "@gmail.com";

function normalizeDuiInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 9);
  if (digits.length <= 8) {
    return digits;
  }

  return `${digits.slice(0, 8)}-${digits.slice(8)}`;
}

function normalizePhoneInput(value: string): string {
  const digits = value.replace(/\D/g, "");
  const localDigits = digits.length > 8 ? digits.slice(-8) : digits;

  if (localDigits.length <= 4) {
    return localDigits;
  }

  return `${localDigits.slice(0, 4)}-${localDigits.slice(4, 8)}`;
}

function sanitizeNameInput(value: string): string {
  return value.replace(/[^\p{L}\s]/gu, "");
}

function normalizeGmailEmailInput(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9@.]/g, "");
  const localPart = cleaned.split("@")[0] ?? "";
  return `${localPart}${GMAIL_SUFFIX}`;
}

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<RegisterFormData>({
    tenantName: "",
    tenantAddress: "",
    nombre: "",
    apellido: "",
    dui: "",
    correo: GMAIL_SUFFIX,
    telefono: "",
    direccion: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});

  const updateField = (field: keyof RegisterFormData, value: string) => {
    let nextValue = value;

    if (field === "nombre" || field === "apellido") {
      nextValue = sanitizeNameInput(value);
    }
    if (field === "dui") {
      nextValue = normalizeDuiInput(value);
    }
    if (field === "telefono") {
      nextValue = normalizePhoneInput(value);
    }
    if (field === "correo") {
      nextValue = normalizeGmailEmailInput(value);
    }

    setFormData((prev) => ({ ...prev, [field]: nextValue }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateStep1 = () => {
    const newErrors: RegisterErrors = {};

    if (!formData.tenantName || formData.tenantName.length < 2) {
      newErrors.tenantName = "El nombre de la organizacion es requerido";
    }

    if (!formData.tenantAddress) {
      newErrors.tenantAddress = "La direccion de la organizacion es requerida";
    }

    setErrors((prev) => ({ ...prev, ...newErrors }));
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors: RegisterErrors = {};

    if (!formData.nombre || formData.nombre.length < 2) {
      newErrors.nombre = "El nombre es requerido";
    } else if (!/^[\p{L}\s]+$/u.test(formData.nombre.trim())) {
      newErrors.nombre = "Solo se permiten letras en el nombre";
    }

    if (!formData.apellido || formData.apellido.length < 2) {
      newErrors.apellido = "El apellido es requerido";
    } else if (!/^[\p{L}\s]+$/u.test(formData.apellido.trim())) {
      newErrors.apellido = "Solo se permiten letras en el apellido";
    }

    if (!formData.dui) {
      newErrors.dui = "El DUI es requerido";
    } else if (!/^\d{8}-\d{1}$/.test(formData.dui)) {
      newErrors.dui = "Formato esperado: 00000000-0";
    }

    if (!formData.correo) {
      newErrors.correo = "El correo electronico es requerido";
    } else if (!/^[a-zA-Z0-9.]+@gmail\.com$/i.test(formData.correo)) {
      newErrors.correo = "Ingresa un correo Gmail valido (usuario@gmail.com)";
    }

    if (!formData.telefono) {
      newErrors.telefono = "El telefono es requerido";
    } else if (!/^\d{4}-\d{4}$/.test(formData.telefono)) {
      newErrors.telefono = "Formato esperado: 7500-0000";
    }

    if (!formData.direccion) {
      newErrors.direccion = "La direccion es requerida";
    }

    if (!formData.password) {
      newErrors.password = "La contrasena es requerida";
    } else if (formData.password.length < 8) {
      newErrors.password = "La contrasena debe tener al menos 8 caracteres";
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = "Debe incluir mayusculas, minusculas y numeros";
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Confirma tu contrasena";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Las contrasenas no coinciden";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleBack = () => {
    setStep(1);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!validateStep2()) return;

    setIsLoading(true);

    try {
      await authService.registerTenant({
        tenant: {
          nombre: formData.tenantName,
          direccion: formData.tenantAddress,
        },
        usuario: {
          nombre: formData.nombre,
          apellido: formData.apellido,
          dui: formData.dui,
          correo: formData.correo,
          telefono: formData.telefono,
          direccion: formData.direccion,
          password: formData.password,
        },
        configuracionInicial: {
          moneda: "USD",
          limiteConsumoFijo: 35,
          precioConsumoFijo: 3,
          tramosConsumo: [
            { desdeM3: 35, hastaM3: 45, cargo: 0.5, modoCobro: "fijo_por_rango" },
            { desdeM3: 45, hastaM3: 55, cargo: 0.5, modoCobro: "fijo_por_rango" },
            { desdeM3: 55, hastaM3: 65, cargo: 0.5, modoCobro: "fijo_por_rango" },
            { desdeM3: 65, hastaM3: null, cargo: 1, modoCobro: "por_m3" },
          ],
          multaRetraso: 2,
          multaNoAsistirReunion: 5,
          multaNoAsistirTrabajo: 10,
        },
      });

      showToast("success", "Cuenta creada exitosamente");
      router.push("/login");
    } catch (error: unknown) {
      const err = error as { message?: string };
      showToast("error", err.message || "No fue posible crear la cuenta");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-shell min-h-screen">
      <div className="absolute right-4 top-4 z-20 md:right-6 md:top-6">
        <ModeToggle />
      </div>

      <div className="relative mx-auto flex min-h-screen w-full max-w-7xl items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full gap-6 xl:grid-cols-[0.92fr_1.08fr]">
          <Card className="surface-panel border-0">
            <CardContent className="flex h-full flex-col justify-between gap-8 p-7 sm:p-8">
              <div className="space-y-8">
                <div className="flex items-center gap-4">
                  <div className="brand-gradient flex size-14 items-center justify-center rounded-[1.35rem] shadow-lg shadow-primary/20">
                    <Droplets className="size-6 text-primary-foreground" />
                  </div>
                  <div>
                    <p className="eyebrow">Mizu onboarding</p>
                    <h1 className="text-2xl font-semibold tracking-[-0.04em] text-foreground">
                      Crea tu espacio operativo.
                    </h1>
                  </div>
                </div>

                <div className="space-y-4">
                  <Badge variant="outline" className="border-primary/20 bg-primary/10 text-primary">
                    Configuracion inicial en dos pasos
                  </Badge>
                  <p className="max-w-2xl text-3xl font-semibold tracking-[-0.05em] text-foreground md:text-4xl">
                    Registra la organizacion y define al primer administrador sin perder claridad.
                  </p>
                  <p className="max-w-xl text-base leading-7 text-muted-foreground">
                    El flujo esta dividido para que el alta inicial sea mas ordenada: primero la organizacion, luego la cuenta que administrara la operacion.
                  </p>
                </div>
              </div>

              <div className="grid gap-3">
                {steps.map((item) => (
                  <div
                    key={item.number}
                    className={`rounded-2xl border p-4 transition-colors ${
                      step === item.number
                        ? "border-primary/20 bg-primary/10"
                        : step > item.number
                          ? "border-primary/15 bg-primary/8"
                          : "border-border/70 bg-background/45"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex size-9 items-center justify-center rounded-xl text-sm font-semibold ${
                          step > item.number
                            ? "bg-primary text-primary-foreground"
                            : step === item.number
                              ? "bg-primary/15 text-primary"
                              : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {step > item.number ? <Check className="size-4" /> : item.number}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{item.title}</p>
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="surface-panel-strong border-0">
            <CardHeader className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="gap-1.5 border-primary/20 bg-primary/10 text-primary">
                  <ShieldCheck className="size-3.5" />
                  Registro seguro
                </Badge>
                <Badge variant="outline">Paso {step} de 2</Badge>
              </div>
              <div className="space-y-2">
                <CardTitle className="text-2xl">
                  {step === 1 ? "Datos de la organizacion" : "Cuenta administradora"}
                </CardTitle>
                <CardDescription>
                  {step === 1
                    ? "Define el nombre y la direccion base del tenant."
                    : "Completa el perfil del primer usuario administrador."}
                </CardDescription>
              </div>
            </CardHeader>

            <form onSubmit={handleSubmit}>
              <CardContent className="space-y-5">
                {step === 1 ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="tenantName">Nombre de la organizacion</Label>
                      <Input
                        id="tenantName"
                        type="text"
                        placeholder="Residencial Los Robles"
                        value={formData.tenantName}
                        onChange={(event) => updateField("tenantName", event.target.value)}
                        className={errors.tenantName ? "border-destructive focus-visible:ring-destructive/20" : ""}
                      />
                      {errors.tenantName ? <p className="text-sm text-destructive">{errors.tenantName}</p> : null}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="tenantAddress">Direccion principal</Label>
                      <Input
                        id="tenantAddress"
                        type="text"
                        placeholder="San Salvador, Calle Principal #12"
                        value={formData.tenantAddress}
                        onChange={(event) => updateField("tenantAddress", event.target.value)}
                        className={errors.tenantAddress ? "border-destructive focus-visible:ring-destructive/20" : ""}
                      />
                      {errors.tenantAddress ? <p className="text-sm text-destructive">{errors.tenantAddress}</p> : null}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="nombre">Nombre</Label>
                        <Input
                          id="nombre"
                          type="text"
                          placeholder="Carlos"
                          value={formData.nombre}
                          onChange={(event) => updateField("nombre", event.target.value)}
                          className={errors.nombre ? "border-destructive focus-visible:ring-destructive/20" : ""}
                        />
                        {errors.nombre ? <p className="text-sm text-destructive">{errors.nombre}</p> : null}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="apellido">Apellido</Label>
                        <Input
                          id="apellido"
                          type="text"
                          placeholder="Martinez"
                          value={formData.apellido}
                          onChange={(event) => updateField("apellido", event.target.value)}
                          className={errors.apellido ? "border-destructive focus-visible:ring-destructive/20" : ""}
                        />
                        {errors.apellido ? <p className="text-sm text-destructive">{errors.apellido}</p> : null}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="dui">DUI</Label>
                        <Input
                          id="dui"
                          type="text"
                          placeholder="00000000-0"
                          value={formData.dui}
                          onChange={(event) => updateField("dui", event.target.value)}
                          className={errors.dui ? "border-destructive focus-visible:ring-destructive/20" : ""}
                          maxLength={10}
                          inputMode="numeric"
                        />
                        {errors.dui ? <p className="text-sm text-destructive">{errors.dui}</p> : null}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="telefono">Telefono</Label>
                        <div className="flex rounded-md border border-input bg-background">
                          <span className="inline-flex items-center border-r border-input px-3 text-sm text-muted-foreground">{COUNTRY_CODE}</span>
                          <Input
                            id="telefono"
                            type="tel"
                            placeholder="7500-0000"
                            value={formData.telefono}
                            onChange={(event) => updateField("telefono", event.target.value)}
                            className={errors.telefono ? "border-0 focus-visible:ring-destructive/20" : "border-0 focus-visible:ring-0"}
                            maxLength={9}
                            inputMode="numeric"
                          />
                        </div>
                        {errors.telefono ? <p className="text-sm text-destructive">{errors.telefono}</p> : null}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="correo">Correo electronico</Label>
                      <Input
                        id="correo"
                        type="text"
                        inputMode="email"
                        placeholder={`admin${GMAIL_SUFFIX}`}
                        value={formData.correo}
                        onChange={(event) => updateField("correo", event.target.value)}
                        className={errors.correo ? "border-destructive focus-visible:ring-destructive/20" : ""}
                      />
                      {errors.correo ? <p className="text-sm text-destructive">{errors.correo}</p> : null}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="direccion">Direccion</Label>
                      <Input
                        id="direccion"
                        type="text"
                        placeholder="Casa comun, Residencial Los Robles"
                        value={formData.direccion}
                        onChange={(event) => updateField("direccion", event.target.value)}
                        className={errors.direccion ? "border-destructive focus-visible:ring-destructive/20" : ""}
                      />
                      {errors.direccion ? <p className="text-sm text-destructive">{errors.direccion}</p> : null}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="password">Contrasena</Label>
                        <div className="relative">
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="Crea una contrasena"
                            value={formData.password}
                            onChange={(event) => updateField("password", event.target.value)}
                            className={errors.password ? "border-destructive pr-11 focus-visible:ring-destructive/20" : "pr-11"}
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

                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirmar contrasena</Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          placeholder="Repite la contrasena"
                          value={formData.confirmPassword}
                          onChange={(event) => updateField("confirmPassword", event.target.value)}
                          className={errors.confirmPassword ? "border-destructive focus-visible:ring-destructive/20" : ""}
                        />
                        {errors.confirmPassword ? (
                          <p className="text-sm text-destructive">{errors.confirmPassword}</p>
                        ) : null}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>

              <CardFooter className="flex flex-col items-stretch gap-3">
                {step === 1 ? (
                  <Button type="button" onClick={handleNext} className="w-full">
                    Continuar
                    <ArrowRight className="size-4" />
                  </Button>
                ) : (
                  <>
                    <Button type="button" variant="outline" onClick={handleBack} className="w-full" disabled={isLoading}>
                      <ArrowLeft className="size-4" />
                      Volver
                    </Button>
                    <Button type="submit" className="w-full" disabled={isLoading}>
                      {isLoading ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Creando cuenta...
                        </>
                      ) : (
                        <>
                          Crear cuenta
                          <Check className="size-4" />
                        </>
                      )}
                    </Button>
                  </>
                )}

                <p className="text-center text-sm text-muted-foreground">
                  Ya tienes una cuenta?{" "}
                  <Link href="/login" className="link-brand font-medium">
                    Iniciar sesion
                  </Link>
                </p>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
