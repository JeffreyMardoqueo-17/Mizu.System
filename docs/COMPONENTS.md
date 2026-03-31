# Documentación de Componentes - Mizu

## Componentes UI

### Button

Componente de botón con variantes.

```tsx
import { Button } from "@/components/ui/button"

<Button variant="default" size="default">Aceptar</Button>
<Button variant="outline">Cancelar</Button>
<Button variant="destructive">Eliminar</Button>
<Button variant="ghost">Texto</Button>
```

**Variantes:**
- `default` - Primario (azul agua)
- `outline` - Borde
- `secondary` - Secundario
- `ghost` - Sin fondo
- `destructive` - Peligro
- `link` - Enlace

**Tamaños:**
- `xs`, `sm`, `default`, `lg`, `icon`, `icon-xs`, `icon-sm`, `icon-lg`

---

### DataTable

Tabla avanzada con TanStack Table.

```tsx
import { DataTable } from "@/components/data-table"
import { columns } from "./columns"

<DataTable 
  columns={columns}
  data={projects}
  totalRows={totalProjects}
  onPaginationChange={setPagination}
  onSortingChange={setSorting}
  onRowClick={(row) => router.push(`/projects/${row.id}`)}
  loading={isLoading}
  showColumnVisibility={true}
  showPagination={true}
/>
```

**Props:**
- `columns` - Columnas TanStack Table
- `data` - Datos
- `pageCount` - Total de páginas
- `totalRows` - Total de filas
- `emptyMessage` - Mensaje cuando no hay datos
- `loading` - Estado de carga
- `onRowClick` - Click en fila
- `showColumnVisibility` - Mostrar menú de columnas
- `showPagination` - Mostrar paginación

---

### ThemeProvider

Proveedor de tema para modo claro/oscuro.

```tsx
import { ThemeProvider } from "@/components/theme-provider"

<ThemeProvider
  attribute="class"
  defaultTheme="system"
  enableSystem
  disableTransitionOnChange
>
  {children}
</ThemeProvider>
```

---

### Tabla Estándar

Componente base de tabla.

```tsx
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Encabezado</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>Celda</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

---

## Hooks Personalizados

### useToast

Sistema de notificaciones.

```tsx
import { showToast, toastPromise } from "@/lib/hooks/use-toast"

// Notificación simple
showToast("success", "Operación exitosa")

// Notificación con promesa
toastPromise(saveData(data), {
  loading: "Guardando...",
  success: "Guardado",
  error: "Error"
})
```

**Tipos:**
- `success` - Éxito (verde)
- `error` - Error (rojo)
- `warning` - Advertencia (amarillo)
- `info` - Información (azul)

---

## Servicios

### API Client

Cliente base para requests.

```tsx
import { apiClient } from "@/lib/api/client"

// Configurar token
apiClient.setToken("jwt_token")

// GET
const data = await apiClient.get("/endpoint")

// POST
const result = await apiClient.post("/endpoint", body)

// PUT, PATCH, DELETE funcionan igual
```

### Servicios Específicos

```tsx
import { projectService, sensorService, measurementService } from "@/lib/services"

// Proyectos
projectService.getAll()
projectService.getById(id)
projectService.create(data)
projectService.update(id, data)
projectService.delete(id)

// Sensores
sensorService.getAll()
sensorService.getByProject(projectId)
sensorService.create(data)

// Mediciones
measurementService.getAll()
measurementService.getLatestBySensor(sensorId)
```
