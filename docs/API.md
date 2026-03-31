# Documentación de API - Mizu

## Endpoints

### Autenticación

#### POST /api/auth/login
Iniciar sesión con credenciales.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "data": {
    "user": {
      "id": "uuid",
      "email": "user@example.com",
      "name": "Usuario",
      "role": "admin"
    },
    "token": "jwt_token",
    "refreshToken": "refresh_token",
    "expiresIn": 3600
  }
}
```

#### POST /api/auth/register
Registrar nuevo usuario.

#### POST /api/auth/refresh
Renovar token de acceso.

#### GET /api/auth/me
Obtener usuario actual.

---

### Proyectos

#### GET /api/projects
Obtener lista de proyectos con paginación.

**Query Params:**
- `page` - Número de página
- `limit` - Elementos por página
- `sortBy` - Campo de ordenamiento
- `sortOrder` - asc | desc

#### GET /api/projects/:id
Obtener proyecto por ID.

#### POST /api/projects
Crear nuevo proyecto.

#### PATCH /api/projects/:id
Actualizar proyecto.

#### DELETE /api/projects/:id
Eliminar proyecto.

---

### Sensores

#### GET /api/sensors
Obtener lista de sensores.

#### GET /api/sensors/project/:projectId
Obtener sensores de un proyecto.

#### POST /api/sensors
Crear nuevo sensor.

#### PATCH /api/sensors/:id
Actualizar sensor.

#### DELETE /api/sensors/:id
Eliminar sensor.

---

### Mediciones

#### GET /api/measurements
Obtener mediciones con filtros.

**Query Params:**
- `page`, `limit` - Paginación
- `sensorId` - Filtrar por sensor
- `type` - Tipo de medición
- `startDate`, `endDate` - Rango de fechas
- `quality` - Calidad de datos

#### GET /api/measurements/latest/:sensorId
Obtener última medición de un sensor.

#### GET /api/measurements/aggregated
Obtener mediciones agregadas.

#### POST /api/measurements/bulk
Crear múltiples mediciones.

---

## Manejo de Errores

Todos los endpoints pueden retornar errores en formato:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Mensaje de error",
    "details": {},
    "statusCode": 400
  }
}
```

### Códigos de Error

| Código | Descripción |
|--------|-------------|
| UNAUTHORIZED | No autenticado |
| FORBIDDEN | Sin permisos |
| NOT_FOUND | Recurso no encontrado |
| VALIDATION_ERROR | Error de validación |
| INTERNAL_ERROR | Error interno |

## Autenticación

Todos los endpoints (excepto login y register) requieren el header:
```
Authorization: Bearer <token>
```

El token se obtiene al iniciar sesión y debe ser almacenado localmente.
