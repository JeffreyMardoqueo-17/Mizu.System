"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import { useState } from "react";

import {
  LayoutDashboard,
  Users,
  Settings,
  Activity,
  ChevronRight,
  LogOut,
  Droplets,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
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
    title: "Gestión",
    icon: Users,
    items: [
      { title: "Socios", url: "/dashboard/partners" },
      { title: "Proyectos", url: "/dashboard/projects" },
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
];

const secondaryItems: Array<{ title: string; url: string; icon: typeof Settings }> = [
  { title: "Configuración", url: "/dashboard/settings", icon: Settings },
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
    <Sidebar collapsible="icon" variant="inset">
      {/* HEADER */}
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="h-10">
              <Link href="/dashboard">
                <div className="w-8 h-8 rounded-lg water-gradient flex items-center justify-center">
                  <Droplets className="size-4 text-white" />
                </div>
                <span className="font-semibold text-base">Mizu</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarSeparator />

      {/* MAIN NAV */}
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navegación</SidebarGroupLabel>
          <SidebarMenu>
            {navSections.map((section) => {
              const subItems = section.items;
              const sectionActive = subItems.some((subItem) => isPathActive(subItem.url));
              const isOpen = openSections[section.title] ?? sectionActive;

              return (
                <SidebarMenuItem key={section.title}>
                  <SidebarMenuButton
                    isActive={sectionActive}
                    tooltip={section.title}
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

                  {isOpen && (
                    <SidebarMenuSub>
                      {subItems.map((subItem) => {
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
                  )}
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>

        <div className="mt-auto">
          <SidebarSeparator />
          <SidebarGroup>
            <SidebarGroupLabel>Sistema</SidebarGroupLabel>
            <SidebarMenu>
              {secondaryItems.map((item) => {
                const isActive = isPathActive(item.url);
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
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
        </div>
      </SidebarContent>

      {/* FOOTER */}
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Cerrar sesión" onClick={handleLogout} disabled={loggingOut}>
              <LogOut className="size-4" />
              <span>{loggingOut ? "Cerrando..." : "Cerrar sesión"}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
