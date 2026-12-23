# ADR-05: Visibilidad Obligatoria de Todas las Plataformas (Estado `disabled`)

- **Estado:** Propuesto (pendiente de aprobación — 2026-12-22)
- **Contexto:** Una regla de negocio explícita derivada de la investigación UX/UI y del Hallazgo 4 (`00-resumen-ux-ui.md`, §2 y §4) establece que en la vista de `Resultados` (`Disponible En :`), **siempre se deben mostrar todas las plataformas de streaming contempladas**. Si un título no está disponible en una plataforma, **no se oculta**: se muestra en estado `disabled`.
- **Alternativas evaluadas:**
  - *Ocultar plataformas sin el título:* reduce elementos, pero genera ambigüedad (el usuario no sabe si la app aún no soporta Prime Video/Max/Disney+ o si el título simplemente no está en su catálogo).
  - *Mostrar todas las plataformas siempre, diferenciando habilitadas vs. `disabled`:* entrega certeza inmediata, educa sobre el alcance de la app y se alinea con la heurística H4 (consistencia y estándares).
- **Decisión:** Configurar un conjunto fijo y ordenado de **8 plataformas legales en Chile (`CL`)** en la tabla `platforms` agrupadas por `tier`:
  - **Suscripción (`subscription`):** Netflix, Prime Video, Disney+, Max, Crunchyroll y Paramount+.
  - **Gratis y legal con anuncios (`free`):** Mercado Play y Pluto TV.
  Para evitar sobrecargar la vista `Resultados` (*progressive disclosure*), las tarjetas de búsqueda muestran un resumen compacto de las plataformas disponibles + `"Ver 8 plataformas ›"`, y la nueva vista **`Ficha de Serie` (`app/series/[id].tsx`)** renderiza **siempre las 8 entradas** mediante `PlatformAvailabilityService`, asignando `status: 'available'` o `status: 'disabled'` (borde punteado claro, opacidad atenuada, sin `onPress` y `accessibilityState={{ disabled: true }}`).
- **Consecuencias:**
  - *Positivas:* elimina dudas del usuario sobre cobertura de catálogos; cumple el invariante `INV-01`; es accesible para lectores de pantalla; mantiene un *layout* estable entre distintas series.
  - *Negativas:* requiere diseñar un bloque compacto y legible (grilla/wrap de chips o tarjetas táctiles `≥ 48 dp`) para que las 5 plataformas quepan limpiamente en pantallas móviles pequeñas sin saturación visual.
- **Evidencia / Verificación prevista:** tests unitarios de `PlatformAvailabilityService` (siempre retorna longitud = `5`) y test de componente React Native que verifica estado `disabled` y ausencia de navegación al presionar (`PBI-01`).
