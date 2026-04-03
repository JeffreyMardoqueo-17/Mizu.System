"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { LogOut, ShieldCheck } from "lucide-react";

import { AppSidebar } from "@/components/components/app-sidebar";
import { ModeToggle } from "@/components/components/mode-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AUTH_STORAGE_EVENT, authService } from "@/lib/services/auth";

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

  useEffect(() => {
    if (session.ready && !session.isAuthenticated) {
      router.replace("/login");
    }
  }, [router, session.isAuthenticated, session.ready]);

  const handleLogout = async () => {
    await authService.logout();
    router.push("/login");
  };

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
