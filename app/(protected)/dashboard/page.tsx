import {
  Activity,
  AlertTriangle,
  Droplets,
  Factory,
  Gauge,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const metrics = [
  { title: "Proyectos activos", value: "24", detail: "+3 este mes", icon: Factory },
  { title: "Sensores conectados", value: "156", detail: "142 operativos", icon: Activity },
  { title: "Socios registrados", value: "12", detail: "+2 nuevos", icon: Users },
  { title: "Lecturas del dia", value: "8,934", detail: "15% sobre ayer", icon: Droplets },
];

const recentActivity = [
  { id: 1, title: "Proyecto Norte", detail: "Lectura de flujo dentro de rango", time: "05 min", status: "ok" },
  { id: 2, title: "Sensor SP-023", detail: "Revision sugerida por presion baja", time: "18 min", status: "alert" },
  { id: 3, title: "Agua Limpia CDMX", detail: "Cambio de fase a ejecucion", time: "1 hora", status: "ok" },
  { id: 4, title: "Aqua Solutions", detail: "Nuevo socio incorporado", time: "3 horas", status: "ok" },
];

const projects = [
  { name: "Proyecto Norte", phase: "Operacion", sensors: "48", uptime: "99.4%" },
  { name: "Agua Limpia CDMX", phase: "Implementacion", sensors: "32", uptime: "97.8%" },
  { name: "Aqua Solutions", phase: "Monitoreo", sensors: "26", uptime: "98.9%" },
  { name: "Planta Central", phase: "Mantenimiento", sensors: "18", uptime: "95.2%" },
];

const statusSummary = [
  { label: "Activos", value: "142", tone: "bg-primary" },
  { label: "Mantenimiento", value: "8", tone: "bg-amber-500" },
  { label: "Con falla", value: "6", tone: "bg-destructive" },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Panel principal</p>
          <h1 className="mt-1 text-2xl font-semibold text-foreground">Resumen operativo</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Estado general de proyectos, sensores y eventos recientes.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">Actualizado hace 5 min</Badge>
          <Badge variant="default">Operacion estable</Badge>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <Card key={metric.title} className="surface-panel">
              <CardContent className="flex items-start justify-between gap-4 py-5">
                <div>
                  <p className="text-sm text-muted-foreground">{metric.title}</p>
                  <p className="mt-2 text-[1.75rem] font-semibold leading-none text-foreground">{metric.value}</p>
                  <p className="mt-2 text-sm text-primary">{metric.detail}</p>
                </div>
                <div className="metric-icon size-10">
                  <Icon className="size-4 text-primary" />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.85fr)]">
        <Card className="surface-panel">
          <CardHeader className="border-b border-border pb-4">
            <CardTitle>Actividad reciente</CardTitle>
            <CardDescription>Eventos relevantes registrados durante las ultimas horas.</CardDescription>
          </CardHeader>
          <CardContent className="px-0 py-0">
            <div className="divide-y divide-border">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[1fr_auto] sm:items-start">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {activity.status === "alert" ? (
                        <AlertTriangle className="size-4 text-destructive" />
                      ) : (
                        <span className="h-2 w-2 bg-primary" />
                      )}
                      <p className="text-sm font-medium text-foreground">{activity.title}</p>
                    </div>
                    <p className="mt-1 pl-5 text-sm text-muted-foreground">{activity.detail}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{activity.time}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card className="surface-panel">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle>Indicadores clave</CardTitle>
              <CardDescription>Lecturas consolidadas del sistema.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-3">
                  <Gauge className="size-4 text-primary" />
                  <span className="text-sm text-foreground">Presion promedio</span>
                </div>
                <span className="text-sm font-medium text-foreground">42 psi</span>
              </div>
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-3">
                  <Droplets className="size-4 text-primary" />
                  <span className="text-sm text-foreground">Caudal medio</span>
                </div>
                <span className="text-sm font-medium text-foreground">128 L/s</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Activity className="size-4 text-primary" />
                  <span className="text-sm text-foreground">Disponibilidad</span>
                </div>
                <span className="text-sm font-medium text-foreground">99.2%</span>
              </div>
            </CardContent>
          </Card>

          <Card className="surface-panel">
            <CardHeader className="border-b border-border pb-4">
              <CardTitle>Estado de sensores</CardTitle>
              <CardDescription>Distribucion actual del parque instalado.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-5">
              {statusSummary.map((item) => (
                <div key={item.label} className="flex items-center justify-between border-b border-border pb-3 last:border-b-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <span className={`h-2 w-2 ${item.tone}`} />
                    <span className="text-sm text-foreground">{item.label}</span>
                  </div>
                  <span className="text-sm font-medium text-foreground">{item.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="surface-panel">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Proyectos con seguimiento</CardTitle>
          <CardDescription>Vista resumida de operacion por frente de trabajo.</CardDescription>
        </CardHeader>
        <CardContent className="px-0 py-0">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-muted/55 text-left text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-medium">Proyecto</th>
                  <th className="px-5 py-3 font-medium">Fase</th>
                  <th className="px-5 py-3 font-medium">Sensores</th>
                  <th className="px-5 py-3 font-medium">Disponibilidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {projects.map((project) => (
                  <tr key={project.name}>
                    <td className="px-5 py-3 text-foreground">{project.name}</td>
                    <td className="px-5 py-3 text-muted-foreground">{project.phase}</td>
                    <td className="px-5 py-3 text-foreground">{project.sensors}</td>
                    <td className="px-5 py-3 text-foreground">{project.uptime}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
