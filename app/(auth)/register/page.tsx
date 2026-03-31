"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Droplets, Eye, EyeOff, Loader2, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { authService } from "@/lib/services/auth";
import { showToast } from "@/lib/hooks/use-toast";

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

export default function RegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<RegisterFormData>({
    tenantName: "",
    tenantAddress: "",
    nombre: "",
    apellido: "",
    dui: "",
    correo: "",
    telefono: "",
    direccion: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});

  const updateField = (field: keyof RegisterFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateStep1 = () => {
    const newErrors: RegisterErrors = {};
    
    if (!formData.tenantName || formData.tenantName.length < 2) {
      newErrors.tenantName = "El nombre de la empresa es requerido";
    }
    
    if (!formData.tenantAddress) {
      newErrors.tenantAddress = "La dirección de la empresa es requerida";
    }
    
    if (!formData.nombre || formData.nombre.length < 2) {
      newErrors.nombre = "El nombre es requerido";
    }
    
    if (!formData.apellido || formData.apellido.length < 2) {
      newErrors.apellido = "El apellido es requerido";
    }
    
    if (!formData.dui) {
      newErrors.dui = "El DUI es requerido";
    } else if (!/^\d{8}-\d{1}$/.test(formData.dui)) {
      newErrors.dui = "Formato: 00000000-0";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors: RegisterErrors = {};
    
    if (!formData.nombre || formData.nombre.length < 2) {
      newErrors.nombre = "El nombre es requerido";
    }
    
    if (!formData.apellido || formData.apellido.length < 2) {
      newErrors.apellido = "El apellido es requerido";
    }
    
    if (!formData.dui) {
      newErrors.dui = "El DUI es requerido";
    } else if (!/^\d{8}-\d{1}$/.test(formData.dui)) {
      newErrors.dui = "Formato: 00000000-0";
    }
    
    if (!formData.correo) {
      newErrors.correo = "El correo electrónico es requerido";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.correo)) {
      newErrors.correo = "Ingresa un correo electrónico válido";
    }
    
    if (!formData.telefono) {
      newErrors.telefono = "El teléfono es requerido";
    } else if (!/^\d{4}-\d{4}$/.test(formData.telefono)) {
      newErrors.telefono = "Formato: 7500-0000";
    }
    
    if (!formData.direccion) {
      newErrors.direccion = "La dirección es requerida";
    }
    
    if (!formData.password) {
      newErrors.password = "La contraseña es requerida";
    } else if (formData.password.length < 8) {
      newErrors.password = "La contraseña debe tener al menos 8 caracteres";
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
      newErrors.password = "Debe contener mayúsculas, minúsculas y números";
    }
    
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Confirma tu contraseña";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Las contraseñas no coinciden";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    console.log('handleNext called, validating step 1...');
    console.log('formData:', formData);
    if (validateStep1()) {
      console.log('Validation passed, moving to step 2');
      setStep(2);
    } else {
      console.log('Validation failed, errors:', errors);
    }
  };

  const handleBack = () => {
    console.log('handleBack called, going to step 1');
    setStep(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateStep2()) return;
    
    setIsLoading(true);
    
    try {
      console.log('Sending registration data...');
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
      });
      console.log('Registration successful');
      showToast("success", "¡Cuenta creada exitosamente!");
      router.push("/login");
    } catch (error: unknown) {
      console.error('Registration error:', error);
      const err = error as { code?: string; message?: string };
      showToast("error", err.message || "Error al crear la cuenta");
    } finally {
      setIsLoading(false);
    }
  };

  const steps = [
    { number: 1, title: "Empresa", description: "Datos de la organización" },
    { number: 2, title: "Datos Personales", description: "Información y contraseña" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden py-8">
      <div className="absolute inset-0 water-gradient opacity-80" />
      
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-water-400/20 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-nature-400/10 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '2s' }} />
      </div>
      
      <div className="relative z-10 w-full max-w-lg px-4">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm mb-3">
            <Droplets className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Crear Cuenta</h1>
          <p className="text-white/80 text-sm">Configura tu organización y cuenta</p>
        </div>
        
        <div className="flex justify-center gap-2 mb-6">
          {steps.map((s) => (
            <div
              key={s.number}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full transition-all ${
                step >= s.number
                  ? "bg-white/20 text-white"
                  : "bg-white/10 text-white/50"
              }`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                step > s.number ? "bg-nature-500 text-white" : "bg-white/20"
              }`}>
                {step > s.number ? <Check className="w-3 h-3" /> : s.number}
              </div>
              <span className="text-sm hidden sm:inline">{s.title}</span>
            </div>
          ))}
        </div>
        
        <Card className="glass-effect border-0 shadow-2xl">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-bold text-center">
              {step === 1 ? "Datos de la Empresa" : "Información Personal"}
            </CardTitle>
            <CardDescription className="text-center text-xs">
              {step === 1 
                ? "Ingresa los datos de tu organización" 
                : "Ingresa tus datos y crea una contraseña"}
            </CardDescription>
          </CardHeader>
          
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              {step === 1 ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="tenantName">Nombre de la Empresa</Label>
                    <Input
                      id="tenantName"
                      type="text"
                      placeholder="Mi Empresa S.A. de C.V."
                      value={formData.tenantName}
                      onChange={(e) => updateField("tenantName", e.target.value)}
                      className={errors.tenantName ? "border-destructive" : ""}
                    />
                    {errors.tenantName && (
                      <p className="text-xs text-destructive">{errors.tenantName}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="tenantAddress">Dirección de la Empresa</Label>
                    <Input
                      id="tenantAddress"
                      type="text"
                      placeholder="San Salvador, El Salvador"
                      value={formData.tenantAddress}
                      onChange={(e) => updateField("tenantAddress", e.target.value)}
                      className={errors.tenantAddress ? "border-destructive" : ""}
                    />
                    {errors.tenantAddress && (
                      <p className="text-xs text-destructive">{errors.tenantAddress}</p>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="nombre">Nombre</Label>
                      <Input
                        id="nombre"
                        type="text"
                        placeholder="Juan"
                        value={formData.nombre}
                        onChange={(e) => updateField("nombre", e.target.value)}
                        className={errors.nombre ? "border-destructive" : ""}
                      />
                      {errors.nombre && (
                        <p className="text-xs text-destructive">{errors.nombre}</p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="apellido">Apellido</Label>
                      <Input
                        id="apellido"
                        type="text"
                        placeholder="Pérez"
                        value={formData.apellido}
                        onChange={(e) => updateField("apellido", e.target.value)}
                        className={errors.apellido ? "border-destructive" : ""}
                      />
                      {errors.apellido && (
                        <p className="text-xs text-destructive">{errors.apellido}</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="dui">DUI</Label>
                    <Input
                      id="dui"
                      type="text"
                      placeholder="00000000-0"
                      value={formData.dui}
                      onChange={(e) => updateField("dui", e.target.value)}
                      className={errors.dui ? "border-destructive" : ""}
                      maxLength={10}
                    />
                    {errors.dui && (
                      <p className="text-xs text-destructive">{errors.dui}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="correo">Correo Electrónico</Label>
                    <Input
                      id="correo"
                      type="email"
                      placeholder="correo@ejemplo.com"
                      value={formData.correo}
                      onChange={(e) => updateField("correo", e.target.value)}
                      className={errors.correo ? "border-destructive" : ""}
                    />
                    {errors.correo && (
                      <p className="text-xs text-destructive">{errors.correo}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="telefono">Teléfono</Label>
                    <Input
                      id="telefono"
                      type="tel"
                      placeholder="7500-0000"
                      value={formData.telefono}
                      onChange={(e) => updateField("telefono", e.target.value)}
                      className={errors.telefono ? "border-destructive" : ""}
                    />
                    {errors.telefono && (
                      <p className="text-xs text-destructive">{errors.telefono}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="direccion">Dirección</Label>
                    <Input
                      id="direccion"
                      type="text"
                      placeholder="Tu dirección completa"
                      value={formData.direccion}
                      onChange={(e) => updateField("direccion", e.target.value)}
                      className={errors.direccion ? "border-destructive" : ""}
                    />
                    {errors.direccion && (
                      <p className="text-xs text-destructive">{errors.direccion}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="password">Contraseña</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(e) => updateField("password", e.target.value)}
                        className={errors.password ? "border-destructive pr-10" : "pr-10"}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="text-xs text-destructive">{errors.password}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Mínimo 8 caracteres, mayúsculas, minúsculas y números
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword">Confirmar Contraseña</Label>
                    <Input
                      id="confirmPassword"
                      type="password"
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={(e) => updateField("confirmPassword", e.target.value)}
                      className={errors.confirmPassword ? "border-destructive" : ""}
                    />
                    {errors.confirmPassword && (
                      <p className="text-xs text-destructive">{errors.confirmPassword}</p>
                    )}
                  </div>
                </>
              )}
            </CardContent>
            
            <CardFooter className="flex flex-col gap-3">
              {step === 1 ? (
                <Button 
                  type="button"
                  onClick={handleNext}
                  className="w-full water-gradient hover:opacity-90"
                >
                  Continuar
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <>
                  <Button 
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    className="w-full"
                    disabled={isLoading}
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Atrás
                  </Button>
                  <Button 
                    type="submit"
                    className="w-full water-gradient hover:opacity-90"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creando cuenta...
                      </>
                    ) : (
                      <>
                        Crear Cuenta
                        <Check className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </>
              )}
              
              <p className="text-sm text-center text-muted-foreground">
                ¿Ya tienes una cuenta?{" "}
                <a href="/login" className="text-water-600 hover:underline dark:text-water-400 font-medium">
                  Inicia sesión
                </a>
              </p>
            </CardFooter>
          </form>
        </Card>
        
        <p className="text-center text-white/60 text-xs mt-4">
          © 2026 Mizu. Todos los derechos reservados.
        </p>
      </div>
    </div>
  );
}
