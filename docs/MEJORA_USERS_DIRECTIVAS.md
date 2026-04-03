# Mejora Frontend Users + Directivas

## Rutas dinamicas agregadas

- `/directivas`
- `/directivas/nueva`
- `/directivas/[boardId]`
- `/directivas/[boardId]/miembros`
- `/directivas/[boardId]/historial`
- `/usuarios/[userId]`
- `/change-password`

## Componentes y vistas

- `components/partners/partners-page-client.tsx`
  - filtros avanzados por DUI, nombre, correo, estado
  - paginacion
  - detalle por usuario
  - sin selector de rol
- `app/(protected)/directivas/*`
  - listado
  - creacion
  - detalle
  - miembros
  - historial
- `app/(protected)/usuarios/[userId]/page.tsx`
  - detalle de usuario solo datos personales/estado

## Servicios reutilizados y nuevos

- `lib/services/auth.ts` (extendido)
  - `changeTemporaryPassword`
  - `regenerateTempPassword`
  - `invalidateBoardSessions`
- `lib/services/users-admin.ts` (nuevo)
- `lib/services/boards.ts` (nuevo)

## Guards

- En `app/(protected)/layout.tsx`:
  - valida que exista sesion activa
  - no fuerza cambio de contraseña al entrar

## UX y consistencia visual

- Se mantiene el mismo lenguaje visual (`Card`, `Badge`, `Button`, `Table`, `Input`) ya usado en configuracion.
- Notificaciones con sonner (`showToast`) para exito/error/advertencias.

## Flujo operativo de directivas

1. Se crea una directiva en estado borrador.
2. Desde el detalle de directiva se asignan socios por rol (presidente, tesorero, secretario, vocal, etc.).
3. Cada asignacion dispara backend para:
  - generar contraseña de acceso de 8 a 10 caracteres,
  - dejar el acceso activo durante el periodo,
  - enviar correo con usuario = correo y contraseña,
  - registrar el evento en historial.
4. Al activar la directiva se ejecuta la transición de roles y estados dentro de transacción.
5. El socio no cambia contraseña al ingresar; usa la contraseña emitida para la directiva.
