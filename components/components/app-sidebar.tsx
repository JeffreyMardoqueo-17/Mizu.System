"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  ChevronRight,
  CircleDollarSign,
  Droplets,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  Users,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { authService } from "@/lib/services";

type NavSubItem = {
  title: string;
  url: string;
};

type NavSection = {
  title: string;
  icon: typeof LayoutDashboard;
  items: NavSubItem[];
};

const navSections: NavSection[] = [
  {
    title: "Principal",
    icon: LayoutDashboard,
    items: [
      { title: "Dashboard", url: "/dashboard" },
      { title: "Resumen", url: "/dashboard/overview" },
    ],
  },
  {
    title: "Gestion",
    icon: Users,
    items: [
      { title: "Usuarios", url: "/partners" },
      { title: "Directivas", url: "/directivas" },
      { title: "Reuniones", url: "/reuniones" },
      { title: "Roles", url: "/roles" },
    ],
  },
  {
    title: "Monitoreo",
    icon: Activity,
    items: [
      { title: "Sensores", url: "/dashboard/sensors" },
      { title: "Mediciones", url: "/dashboard/measurements" },
      { title: "Alertas", url: "/dashboard/alerts" },
    ],
  },
  {
    title: "Financiero",
    icon: CircleDollarSign,
    items: [
      { title: "Facturacion", url: "/finanzas" },
    ],
  },
];

const secondaryItems: Array<{ title: string; url: string; icon: typeof Settings }> = [
  { title: "Configuracion", url: "/dashboard/settings", icon: Settings },
];

export function AppSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const isPathActive = (url: string) => {
    const [baseUrl] = url.split("?");
    return pathname === baseUrl || pathname.startsWith(`${baseUrl}/`);
  };

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    await authService.logout();
    router.replace("/login");
    router.refresh();
  };

  return (
    <Sidebar collapsible="icon" variant="sidebar" className="border-sidebar-border">
      <SidebarHeader className="border-b border-sidebar-border px-2 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="h-auto rounded-sm px-2 py-2">
              <Link href="/dashboard" className="items-center gap-3">
                <div className="brand-gradient flex size-8 items-center justify-center rounded-sm">
                  <Droplets className="size-4 text-primary-foreground" />
                </div>
                <div className="grid min-w-0 gap-0 leading-tight">
                  <span className="truncate text-sm font-semibold text-sidebar-foreground">Mizu</span>
                  <span className="truncate text-[11px] text-sidebar-foreground/65">Sistema operativo</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="pt-3">
          <SidebarGroupLabel>Navegacion</SidebarGroupLabel>
          <SidebarMenu>
            {navSections.map((section) => {
              const sectionActive = section.items.some((subItem) => isPathActive(subItem.url));
              const isOpen = openSections[section.title] ?? sectionActive;

              return (
                <SidebarMenuItem key={section.title}>
                  <SidebarMenuButton
                    isActive={sectionActive}
                    tooltip={section.title}
                    className="rounded-sm"
                    onClick={() =>
                      setOpenSections((prev) => ({
                        ...prev,
                        [section.title]: !isOpen,
                      }))
                    }
                  >
                    <section.icon className="size-4" />
                    <span>{section.title}</span>
                    <ChevronRight className={`ml-auto size-4 transition-transform ${isOpen ? "rotate-90" : ""}`} />
                  </SidebarMenuButton>

                  {isOpen ? (
                    <SidebarMenuSub>
                      {section.items.map((subItem) => {
                        const isActive = isPathActive(subItem.url);

                        return (
                          <SidebarMenuSubItem key={`${section.title}-${subItem.title}`}>
                            <SidebarMenuSubButton asChild isActive={isActive}>
                              <Link href={subItem.url}>
                                <span>{subItem.title}</span>
                              </Link>
                            </SidebarMenuSubButton>
                          </SidebarMenuSubItem>
                        );
                      })}
                    </SidebarMenuSub>
                  ) : null}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup className="pt-3">
          <SidebarGroupLabel>Sistema</SidebarGroupLabel>
          <SidebarMenu>
            {secondaryItems.map((item) => {
              const isActive = isPathActive(item.url);

              return (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild isActive={isActive} tooltip={item.title} className="rounded-sm">
                    <Link href={item.url}>
                      <item.icon className="size-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-2 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Cerrar sesion"
              className="rounded-sm"
              onClick={handleLogout}
              disabled={loggingOut}
            >
              <LogOut className="size-4" />
              <span>{loggingOut ? "Cerrando..." : "Cerrar sesion"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
