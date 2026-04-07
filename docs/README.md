# Frontend Docs

Esta carpeta define la linea que vamos a seguir en `mizu_system/`.

## Orden recomendado

1. `ARCHITECTURE.md`
2. `DESIGN.md`
3. `COMPONENTS.md`
4. `API.md`
5. `TROUBLESHOOTING_API_PROXY.md`
6. `modulo-reuniones.md`

## Reglas base

- El frontend debe sentirse como producto serio, no como landing ni demo.
- La vista consume datos a traves de `lib/services`, no con `fetch` directo desde cualquier componente.
- Los tipos se separan por modulo en `lib/types`.
- `components/ui` contiene piezas base reutilizables.
- `components/components` contiene composiciones del producto.
- El verde es el color de enfasis en claro y oscuro; no se deben meter acentos nuevos sin motivo.
- Radios, sombras y decoracion deben mantenerse sobrios.

## Objetivo visual

Buscamos un sistema limpio, profesional y estable para jornadas largas de trabajo. La interfaz debe ayudar a operar, no llamar demasiado la atencion.
