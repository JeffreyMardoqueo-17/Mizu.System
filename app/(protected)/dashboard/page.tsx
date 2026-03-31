"use client";

import { useEffect, useState } from "react";
import { Droplets, Activity, Factory, Users, TrendingUp, TrendingDown, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string | number;
  change?: string;
  trend?: "up" | "down" | "neutral";
  icon: React.ElementType;
  color: string;
}

function StatCard({ title, value, change, trend, icon: Icon, color }: StatCardProps) {
  return (
    <Card className="border-border/50">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold mt-1">{value}</p>
            {change && (
              <div className={`flex items-center gap-1 mt-2 text-sm ${
                trend === "up" ? "text-nature-600 dark:text-nature-400" :
                trend === "down" ? "text-destructive" : "text-muted-foreground"
              }`}>
                {trend === "up" && <TrendingUp className="h-4 w-4" />}
                {trend === "down" && <TrendingDown className="h-4 w-4" />}
                <span>{change}</span>
              </div>
            )}
          </div>
          <div className={`p-3 rounded-xl ${color}`}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    projects: 24,
    sensors: 156,
    partners: 12,
    measurements: 8934,
  });

  const recentActivity = [
    { id: 1, type: "measurement", message: "Nueva lectura de flujo - Proyecto Norte", time: "Hace 5 min" },
    { id: 2, type: "alert", message: "Alerta de presión baja - Sensor SP-023", time: "Hace 15 min" },
    { id: 3, type: "project", message: "Proyecto 'Agua Limpia CDMX' actualizado", time: "Hace 1 hora" },
    { id: 4, type: "partner", message: "Nuevo socio registrado: Aqua Solutions", time: "Hace 3 horas" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Resumen del sistema de gestión de agua</p>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Proyectos Activos"
          value={stats.projects}
          change="+3 este mes"
          trend="up"
          icon={Factory}
          color="bg-water-500"
        />
        <StatCard
          title="Sensores Conectados"
          value={stats.sensors}
          change="+12 esta semana"
          trend="up"
          icon={Activity}
          color="bg-nature-500"
        />
        <StatCard
          title="Socios Registrados"
          value={stats.partners}
          change="+2 este mes"
          trend="up"
          icon={Users}
          color="bg-water-600"
        />
        <StatCard
          title="Mediciones Hoy"
          value={stats.measurements.toLocaleString()}
          change="+15% vs ayer"
          trend="up"
          icon={Droplets}
          color="bg-water-700"
        />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Actividad Reciente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 pb-3 border-b border-border last:border-0 last:pb-0">
                  <div className={`mt-1 p-1.5 rounded-lg ${
                    activity.type === "alert" ? "bg-destructive/10" : "bg-water-500/10"
                  }`}>
                    {activity.type === "alert" ? (
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                    ) : (
                      <Droplets className="h-4 w-4 text-water-500" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">{activity.message}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Estado de Sensores</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-nature-500" />
                  <span className="text-sm">Activos</span>
                </div>
                <span className="text-sm font-medium">142</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <span className="text-sm">Mantenimiento</span>
                </div>
                <span className="text-sm font-medium">8</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-destructive" />
                  <span className="text-sm">Con Fallo</span>
                </div>
                <span className="text-sm font-medium">6</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
