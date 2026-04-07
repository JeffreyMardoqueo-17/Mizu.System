# Troubleshooting API Proxy (Users y Directivas)

## Sintoma

En frontend aparecen errores como:

- `POST /api-proxy/users` -> `500 Internal Server Error`
- `POST /api-proxy/boards` -> `500 Internal Server Error`

## Causa raiz identificada

1. Crear socio (`/users`):
- La base de datos tiene restriccion unica en `correo` y `dui`.
- Al enviar un correo o DUI ya existente, PostgreSQL devolvia `23505 (unique_violation)`.
- Ese error no estaba mapeado y terminaba como `500`.

2. Crear directiva (`/boards`):
- El repositorio enviaba `DateOnly` directo como parametro de Dapper.
- Dapper no soportaba ese tipo en ese flujo y lanzaba `NotSupportedException`.
- Resultado: `500` al crear directiva.

3. Listar directivas (`GET /boards`):
- El modelo `Board` usaba `DateOnly` para `fecha_inicio` y `fecha_fin`.
- En algunas lecturas Dapper recibia `DateTime` y fallaba el cast (`Invalid cast from DateTime to DateOnly`).
- Resultado: `500` al cargar listado de directivas.

## Solucion aplicada

1. Backend users:
- Se captura `PostgresException` con codigo `UniqueViolation (23505)`.
- Se responde `409 Conflict` con mensaje de negocio:
  - `Ya existe un usuario con ese correo.`
  - `Ya existe un usuario con ese DUI.`

2. Backend directivas:
- Se convierte `DateOnly` a `DateTime` antes de ejecutar SQL en create/update.
- Con esto se elimina el `NotSupportedException` de Dapper.

3. Backend listado de directivas:
- Se ajusto el modelo interno de `Board` para manejar fechas como `DateTime`.
- En la salida de DTO se transforma a `DateOnly` para mantener el contrato del API.
- Con esto se elimina el error de parseo en `GET /boards`.

## Flujo de error y resolucion

```mermaid
flowchart TD
    A[Frontend: POST /api-proxy/users o /api-proxy/boards] --> B[Next.js rewrite /api-proxy -> API .NET]
    B --> C{Operacion}

    C -->|Crear usuario| D[Insert en usuarios]
    D --> E{Duplicado correo o DUI?}
    E -->|Si| F[PostgreSQL 23505]
    F --> G[API captura PostgresException]
    G --> H[Respuesta 409 con mensaje funcional]
    E -->|No| I[Usuario creado]

    C -->|Crear directiva| J[Insert/Update directiva]
    J --> K{Parametro fecha}
    K -->|DateOnly sin convertir| L[NotSupportedException Dapper]
    L --> M[500 Internal Server Error]
    K -->|DateOnly -> DateTime| N[Operacion exitosa]
```

## Checklist rapido de validacion

1. Crear socio con correo nuevo: debe devolver 200.
2. Crear socio con correo repetido: debe devolver 409, no 500.
3. Crear directiva con fechas validas: debe devolver 200.
4. Revisar logs: ya no debe aparecer `DateOnly cannot be used as a parameter value`.
5. Cargar listado de directivas: debe devolver 200 (ya no `Invalid cast from DateTime to DateOnly`).

## Notas operativas

- Si cambias codigo en API y estas en Docker, reconstruye y recrea contenedor:
  - `docker compose build api`
  - `docker compose up -d --force-recreate api`
- Si cambias `next.config.ts`, reinicia `npm run dev` para que el rewrite aplique.
