# Mizu - Sistema de Gestión de Proyectos de Agua

## Descripción

Mizu es un sistema integral para la gestión de proyectos de agua y monitoreo de sensores en tiempo real. Diseñado para profesionales de la industria del agua, ofrece una plataforma moderna y escalable para administrar proyectos, sensores y mediciones.

## Características

- **Gestión de Proyectos**: Crear, editar y monitorear proyectos de infraestructura de agua
- **Monitoreo de Sensores**: Seguimiento en tiempo real de múltiples tipos de sensores
- **Mediciones**: Registro y análisis de datos de flujo, presión, nivel, temperatura, turbidez, pH, conductividad, oxígeno disuelto y cloro
- **Interfaz Profesional**: Diseño moderno con Tailwind CSS v4 y componentes shadcn/ui
- **Soporte Multi-tema**: Modo claro y oscuro con ThemeProvider

## Estructura del Proyecto

```
mizu_system/
├── app/                    # Next.js App Router
│   ├── globals.css         # Estilos globales con theme
│   └── layout.tsx          # Layout raíz
├── components/
│   ├── ui/                 # Componentes base shadcn/ui
│   ├── data-table/         # Componente DataTable reutilizable
│   └── theme-provider.tsx  # Provider de tema
├── lib/
│   ├── api/                # Cliente API
│   ├── services/           # Servicios de API
│   ├── types/              # TypeScript DTOs y tipos
│   ├── config/             # Configuración
│   └── hooks/              # Hooks personalizados
├── hooks/                  # Hooks adicionales
└── docs/                   # Documentación
```

## Componentes

### DataTable

Componente reutilizable para tablas con soporte para:
- Ordenamiento
- Filtrado
- Paginación
- Visibilidad de columnas
- Selección de filas
- Loading states

```tsx
import { DataTable } from "@/components/data-table"
import { columns } from "./columns"

<DataTable 
  columns={columns} 
  data={data} 
  totalRows={total}
  onPaginationChange={handlePagination}
  onSortingChange={handleSorting}
/>
```

### Servicios API

Los servicios proporcionan una capa de abstracción sobre el cliente API:

```tsx
import { projectService, measurementService, sensorService } from "@/lib/services"

// Obtener proyectos
const projects = await projectService.getAll({ page: 1, limit: 10 })

// Crear proyecto
const newProject = await projectService.create({
  name: "Nuevo Proyecto",
  description: "Descripción",
  location: { latitude: 0, longitude: 0 },
  startDate: new Date()
})
```

### Tipos TypeScript

Todos los tipos están definidos en `lib/types/`:

- `auth.ts` - Autenticación y usuarios
- `project.ts` - Proyectos
- `sensor.ts` - Sensores
- `measurement.ts` - Mediciones
- `api.ts` - Respuestas API genéricas

### Notificaciones

Sistema de toast con sonner:

```tsx
import { showToast, toastPromise } from "@/lib/hooks/use-toast"

showToast("success", "Proyecto creado exitosamente")

toastPromise(createProject(data), {
  loading: "Creando proyecto...",
  success: "Proyecto creado",
  error: "Error al crear"
})
```

## Variables de Entorno

Copia `.env.example` a `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
NEXT_PUBLIC_API_TIMEOUT=30000
NEXT_PUBLIC_ENABLE_ANALYTICS=false
```

## Paleta de Colores

El sistema utiliza una paleta de colores inspirada en el agua y la naturaleza:

### Colores de Agua (Water)
- `water-50` a `water-900` - Azul marino/profundo

### Colores de Naturaleza (Nature)
- `nature-50` a `nature-900` - Verde para elementos naturales

### Colores Base
- `primary` - Azul agua principal
- `secondary` - Verde naturaleza
- `accent` - Acentos

## Tecnologías

- **Framework**: Next.js 16
- **UI**: React 19, Tailwind CSS v4
- **Componentes**: shadcn/ui, Radix UI
- **Tablas**: TanStack Table v8
- **Tipado**: TypeScript
- **Notificaciones**: Sonner
- **Iconos**: Lucide React, Hugeicons

## Contribución

1. Fork el repositorio
2. Crea una rama (`git checkout -b feature/nueva-caracteristica`)
3. Commit tus cambios (`git commit -m 'Add nueva caracteristica'`)
4. Push a la rama (`git push origin feature/nueva-caracteristica`)
5. Abre un Pull Request
