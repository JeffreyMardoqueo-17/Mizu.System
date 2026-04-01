# Frontend Architecture

## Objetivo

Mantener un frontend facil de escalar, facil de leer y consistente entre modulos.

## Estructura

- `app/`
  Define rutas, layouts y vistas de pagina.
- `components/ui/`
  Componentes base: botones, inputs, cards, sidebar, dialog, tooltip.
- `components/components/`
  Componentes del producto compuestos sobre `ui`.
- `lib/api/`
  Cliente HTTP comun.
- `lib/services/`
  Un servicio por modulo del backend.
- `lib/types/`
  DTOs y contratos tipados por modulo.
- `docs/`
  Reglas de arquitectura, diseno e interacciones.

## Flujo correcto

La ruta o vista solicita datos al servicio.

El servicio usa `apiClient`.

`apiClient` es la unica capa que conoce la URL base y el detalle del request.

Los tipos viven en `lib/types/<modulo>.ts`.

## Reglas no negociables

- Una pagina no debe tener URLs hardcodeadas del backend si ya existe un servicio.
- Un componente visual no debe mezclar logica de negocio grande.
- Si un modulo crece, debe tener:
  - `lib/types/<modulo>.ts`
  - `lib/services/<modulo>.ts`
  - su ruta dentro de `app/`
- No mezclar tipos de un modulo con otro solo por comodidad.
- Si una vista necesita varias secciones grandes, se divide en bloques o componentes del modulo.

## Estado y carga

- El estado temporal de formularios vive en la vista del modulo.
- Los estados obligatorios son: `isLoading`, `isSaving`, `errorMessage` y validacion si aplica.
- Los errores de carga deben verse en la pantalla, no solo en consola.
- Los cambios exitosos deben confirmarse con toast.

## Regla para nuevas pantallas

Antes de crear una vista nueva:

1. Definir el contrato en `lib/types`.
2. Crear o ampliar el servicio del modulo.
3. Construir la vista con cards y bloques claros.
4. Validar que la UI siga el lenguaje visual del sistema.
