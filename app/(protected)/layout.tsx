"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Bell, LogOut, ShieldCheck, TriangleAlert } from "lucide-react";

import { AppSidebar } from "@/components/components/app-sidebar";
import { ModeToggle } from "@/components/components/mode-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AUTH_STORAGE_EVENT, authService } from "@/lib/services/auth";
import { metersService } from "@/lib/services";
import type { MeterRuleConflictReportDto } from "@/lib/types";

type StoredUser = {
  nombre?: string;
  apellido?: string;
  correo?: string;
  rol?: string;
  refreshToken?: string;
} | null;

type SessionSnapshot = {
  ready: boolean;
  isAuthenticated: boolean;
  user: {
    nombre: string;
    apellido: string;
    correo: string;
    rol: string;
  } | null;
};

const STORAGE_KEY = "mizu_user_info";

const serverSnapshot: SessionSnapshot = {
  ready: false,
  isAuthenticated: false,
  user: null,
};

const anonymousSnapshot: SessionSnapshot = {
  ready: true,
  isAuthenticated: false,
  user: null,
};

let cachedRawSession: string | null | undefined;
let cachedSessionSnapshot: SessionSnapshot = anonymousSnapshot;

function createSnapshot(stored: string | null): SessionSnapshot {
  if (!stored) {
    return anonymousSnapshot;
  }

  try {
    const user = JSON.parse(stored) as StoredUser;

    return {
      ready: true,
      isAuthenticated: Boolean(user?.refreshToken),
      user: {
        nombre: user?.nombre ?? "",
        apellido: user?.apellido ?? "",
        correo: user?.correo ?? "",
        rol: user?.rol ?? "",
      },
    };
  } catch {
    return anonymousSnapshot;
  }
}

function subscribe(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleChange = () => onStoreChange();

  window.addEventListener("storage", handleChange);
  window.addEventListener(AUTH_STORAGE_EVENT, handleChange);

  return () => {
    window.removeEventListener("storage", handleChange);
    window.removeEventListener(AUTH_STORAGE_EVENT, handleChange);
  };
}

function getSessionSnapshot(): SessionSnapshot {
  if (typeof window === "undefined") {
    return serverSnapshot;
  }

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === cachedRawSession) {
    return cachedSessionSnapshot;
  }

  cachedRawSession = stored;
  cachedSessionSnapshot = createSnapshot(stored);
  return cachedSessionSnapshot;
}

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const session = useSyncExternalStore(subscribe, getSessionSnapshot, () => serverSnapshot);
  const [meterConflictReport, setMeterConflictReport] = useState<MeterRuleConflictReportDto | null>(null);

  useEffect(() => {
    if (session.ready && !session.isAuthenticated) {
      router.replace("/login");
    }
  }, [router, session.isAuthenticated, session.ready]);

  useEffect(() => {
    if (!session.ready || !session.isAuthenticated) {
      return;
    }

    let cancelled = false;

    const loadWarnings = async () => {
      try {
        const report = await metersService.getActiveConflicts();
        if (!cancelled) {
          setMeterConflictReport(report);
        }
      } catch {
        if (!cancelled) {
          setMeterConflictReport(null);
        }
      }
    };

    void loadWarnings();
    const interval = window.setInterval(() => {
      void loadWarnings();
    }, 45000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [session.isAuthenticated, session.ready]);

  const handleLogout = async () => {
    await authService.logout();
    router.push("/login");
  };

  const totalWarnings = meterConflictReport?.totalUsuariosEnConflicto ?? 0;

  if (!session.ready) {
    return (
      <div className="app-shell flex min-h-screen items-center justify-center px-6">
        <div className="flex flex-col items-center gap-4">
          <div className="loading-ring h-10 w-10 animate-spin rounded-full border-4" />
          <p className="text-sm text-muted-foreground">Cargando panel...</p>
        </div>
      </div>
    );
  }

  return (
    <SidebarProvider className="app-shell h-svh overflow-hidden">
      <AppSidebar />
      <SidebarInset className="h-full min-h-0 overflow-hidden bg-transparent">
        <div className="flex h-full min-h-0 flex-col overflow-hidden">
          <header className="flex h-14 items-center justify-between border-b border-border bg-background px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <SidebarTrigger className="shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">Mizu</p>
                <p className="hidden truncate text-xs text-muted-foreground sm:block">
                  Plataforma de gestion operativa
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              <Badge variant="outline" className="hidden gap-1.5 sm:inline-flex">
                <ShieldCheck className="size-3.5" />
                Sesion activa
              </Badge>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative" aria-label="Notificaciones">
                    <Bell className="size-4" />
                    {totalWarnings > 0 ? (
                      <span className="absolute -right-0.5 -top-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                        {totalWarnings}
                      </span>
                    ) : null}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={8} className="w-80">
                  <DropdownMenuLabel>Advertencias</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {totalWarnings > 0 ? (
                    <>
                      <DropdownMenuItem
                        onClick={() => {
                          const first = meterConflictReport?.usuariosEnConflicto[0];
                          if (!first) {
                            router.push("/partners");
                            return;
                          }

                          router.push(`/partners?partnerMeters=${first.usuarioId}&metersOpen=1`);
                        }}
                        className="cursor-pointer items-start"
                      >
                        <TriangleAlert className="mt-0.5 size-4 text-amber-500" />
                        <div className="space-y-0.5">
                          <p className="text-sm font-medium">Usuarios con exceso de contadores activos</p>
                          <p className="text-xs text-muted-foreground">
                            {totalWarnings} caso(s) no concuerdan con la regla actual.
                          </p>
                        </div>
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <DropdownMenuItem disabled>
                      <span className="text-xs text-muted-foreground">Sin advertencias por el momento.</span>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              <div className="hidden text-right md:block">
                <p className="text-sm font-medium text-foreground">
                  {session.user ? `${session.user.nombre} ${session.user.apellido}`.trim() || "Usuario" : "Usuario"}
                </p>
                <p className="text-xs text-muted-foreground">{session.user?.rol || "Administrador"}</p>
              </div>
              <ModeToggle />
              <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-2">
                <LogOut className="size-4" />
                <span className="hidden sm:inline">Salir</span>
              </Button>
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-hidden bg-background-page/60 p-4 sm:p-6">
            <div className="h-full min-h-0 overflow-y-auto">{children}</div>
          </main>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
