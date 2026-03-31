"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/components/app-sidebar";
import { ModeToggle } from "@/components/components/mode-toggle";
import { FloatingToaster } from "@/components/components/floating-toaster";
import { ToastProvider } from "@/lib/hooks/toast-context";
import { ThemeProvider } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { authService } from "@/lib/services/auth";
import { LogOut } from "lucide-react";

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<{ nombre: string; correo: string; rol: string } | null>(null);

  useEffect(() => {
    const isAuthenticated = authService.checkAuth();
    
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    const stored = localStorage.getItem("mizu_user_info");
    if (stored) {
      const userInfo = JSON.parse(stored);
      setUser(userInfo);
    }
    setIsLoading(false);
  }, [router]);

  const handleLogout = async () => {
    await authService.logout();
    router.push("/login");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-water-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <ToastProvider>
        <SidebarProvider className="h-svh overflow-hidden">
          <AppSidebar />
          <SidebarInset className="h-full min-h-0 overflow-hidden">
            <div className="flex h-full min-h-0 flex-col overflow-hidden">
              <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur">
                <SidebarTrigger />
                <div className="flex items-center gap-2">
                  <ModeToggle />
                  <div className="text-right leading-tight">
                    <p className="text-sm font-semibold text-foreground">
                      {user?.nombre || "Usuario"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {user?.rol || "Administrador"}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleLogout}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              </header>

              <main className="min-h-0 flex-1 overflow-hidden p-3 md:p-4">
                <div className="bg-card border-border h-full min-h-0 overflow-y-auto overflow-x-hidden rounded-xl border p-4 md:p-5">
                  {children}
                </div>
              </main>
            </div>
          </SidebarInset>
        </SidebarProvider>
        <FloatingToaster />
      </ToastProvider>
    </ThemeProvider>
  );
}
