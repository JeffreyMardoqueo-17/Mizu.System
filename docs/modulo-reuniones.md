# Modulo Reuniones Frontend

## Objetivo

Dar soporte operativo al flujo de reuniones desde la interfaz protegida.

## Rutas

- `/reuniones`
- `/reuniones/[reunionId]`

## Pantalla de listado

- Resume reuniones programadas, en curso y finalizadas.
- Permite crear una reunion con titulo, fecha, hora y puntos a tratar.
- Cada tarjeta lleva al detalle para gestionar asistencia y cierre.

## Pantalla de detalle

- Muestra los datos generales de la reunion.
- Permite editar la reunion solo si no esta finalizada.
- Permite iniciar la reunion si esta programada.
- Permite marcar asistencia por socio.
- Permite guardar acuerdos y notas de secretaria.
- Permite finalizar la reunion con hora de cierre.
- Al quedar finalizada, todos los controles de edicion quedan deshabilitados.

## Servicios y tipos

- `lib/services/reuniones.ts`
- `lib/types/reuniones.ts`

## Criterio visual

- Usar `surface-panel`, `eyebrow`, `Badge` y los controles base del sistema.
- Mantener la vista clara y operativa, sin decoracion innecesaria.