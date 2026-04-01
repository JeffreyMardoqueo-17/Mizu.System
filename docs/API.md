# Frontend API Consumption

## Regla base

La vista no consume el backend directamente.

Siempre seguimos este flujo:

`page` -> `service` -> `apiClient`

## `apiClient`

`lib/api/client.ts` concentra:

- base URL
- headers
- metodos `get`, `post`, `put`, `patch`, `delete`
- manejo comun de errores

## Servicios actuales

- `lib/services/auth.ts`
- `lib/services/config.ts`

Cada servicio representa un modulo del backend y expone metodos con nombre claro.

## Tipos actuales

- `lib/types/auth.ts`
- `lib/types/config.ts`
- `lib/types/api.ts`

## Modulo de configuracion

Endpoint usado:

- `GET /config/{tenantId}`
- `PUT /config/{tenantId}`

Servicio:

```ts
configService.getByTenantId(tenantId)
configService.updateByTenantId(tenantId, payload)
```

Vista actual:

- `app/(protected)/dashboard/settings/page.tsx`

## Regla para nuevos endpoints

Si se agrega un modulo nuevo:

1. Crear tipos del modulo.
2. Crear servicio del modulo.
3. Consumirlo desde la vista.
4. Manejar loading, error y success de forma visible.
