# ADR-02: Viabilidad Técnica y Estrategia en Cascada de Deep Linking a Capítulos Exactos

- **Estado:** Propuesto (pendiente de aprobación — 2026-12-22)
- **Contexto:** La regla de negocio clave exige que, al pulsar **`Reproducir Ahora`** en `Capítulo Al Detalle`, la app redirija directamente al **capítulo exacto** dentro de la app de streaming correspondiente (Netflix, Prime Video, Disney+, Max, Crunchyroll). Sin embargo, es necesario evaluar con rigor qué tan factible es resolver esos enlaces de forma legal, mantenible y segura, sin *scraping* ni violación de términos de servicio (`RES-01`).

## Evaluación de Viabilidad Real por Plataforma (Chile — `CL`)

**Limitación raíz transversal:** Las APIs públicas y legales de catálogo (como TMDB API v3 o los endpoints públicos de *watch providers*) entregan metadatos de series, temporadas, duración de episodios y disponibilidad por plataforma/país, pero **NO exponen los IDs internos propietarios de episodio** de las plataformas de streaming.

| Plataforma | Patrón HTTPS de capítulo exacto (Nivel 1) | Patrón HTTPS de ficha de serie (Nivel 2) | Patrón HTTPS de búsqueda oficial (Nivel 3) | API pública abierta `(TMDB, S, E) → ID` | Viabilidad real sin acuerdo partner / sin scraping |
| --- | --- | --- | --- | --- | --- |
| **Netflix** | `https://www.netflix.com/watch/<episode_id>` | `https://www.netflix.com/title/<title_id>` | `https://www.netflix.com/search?q=<serie>` | No (IDs cerrados y variables por catálogo/región). | **Baja/Media:** posible solo para enlaces curados manualmente en seed; no automatizable gratis. |
| **Prime Video** | `https://app.primevideo.com/detail?gti=<gti>` | `https://app.primevideo.com/detail?gti=<series_gti>` | `https://www.primevideo.com/search/ref=atv_nb_sr?phrase=<serie>` | No (identificadores `gti`/ASIN cerrados y dependientes de tienda `CL`). | **Baja:** requiere curación manual o API comercial agregadora. |
| **Disney+** | `https://www.disneyplus.com/play/<contentId>` | `https://www.disneyplus.com/series/<slug>/<entityId>` | `https://www.disneyplus.com/search?q=<serie>` | No (IDs cerrados; además restructurados tras la fusión con Star+ en LATAM). | **Baja:** sin mapeo público; Nivel 2/3 es el camino estable. |
| **Max** | `https://play.max.com/video/watch/<uuid>` | `https://play.max.com/show/<uuid>` | `https://play.max.com/search/result?q=<serie>` | No (UUIDs propietarios cerrados). | **Baja:** solo curación manual o partner comercial. |
| **Crunchyroll** | `https://www.crunchyroll.com/watch/<episode_id>/<slug>` | `https://www.crunchyroll.com/series/<id>/<slug>` | `https://www.crunchyroll.com/search?q=<serie>` | No (API oficial cerrada a socios; endpoints no oficiales violarían ToS). | **Baja:** curación manual para títulos populares; Nivel 3 seguro para el resto. |

> **Alternativa comercial futura (fuera del MVP):** si en el futuro el proyecto cuenta con presupuesto, servicios licenciatarios como JustWatch Partner API, Reelgood o Watchmode ofrecen *deep links* más ricos (principalmente a nivel de serie/temporada y en algunos mercados a nivel de episodio), pero tienen costo mensual y cobertura parcial en LATAM.

## Alternativas Evaluadas

1. **Prometer solo *deep links* a capítulo exacto vía scraping:** **Descartada.** Frágil ante cambios de DOM/API, viola términos de servicio (`RES-01`) y arriesga bloqueos legales/técnicos.
2. **Usar *custom URL schemes* (`nflx://`, `disneyplus://`, etc.):** **Descartada.** Fallan con error cuando la app destino no está instalada y no degradan limpiamente al navegador web oficial.
3. **Cascada de 3 Niveles con HTTPS Universal Links / App Links + *Allowlist* estricta (`DeepLinkResolver`):** **Elegida.** Aprovecha al máximo los enlaces exactos verificados cuando existen y nunca deja al usuario en un callejón sin salida.

## Decisión

Implementar el servicio de dominio **`DeepLinkResolver`** con una **cascada de 3 niveles** usando exclusivamente **HTTPS Universal Links / App Links** (el sistema operativo abre la app nativa si está instalada, o el sitio oficial seguro en navegador si no lo está):

1. **Nivel 1 — Capítulo exacto (`episode_deep_url`):** si el registro tiene URL de episodio **verificada** (`is_verified = 1`), abrir directamente ese capítulo.
2. **Nivel 2 — Ficha de serie (`series_deep_url`):** si no existe enlace de episodio pero sí ficha oficial de la serie, abrirla y mostrar aviso contextual (*"Abriendo Dark en Netflix · Selecciona T1 Cap. 2"*).
3. **Nivel 3 — Búsqueda oficial segura (`search_url_template`):** si no hay enlace directo verificado, abrir la búsqueda oficial HTTPS de la plataforma con el nombre de la serie sanitizado (`encodeURIComponent`), indicando al usuario el capítulo elegido (*"Buscando Dark en Netflix · Elige T1 Cap. 2"*).

### Controles de seguridad y compatibilidad móvil obligatorios (`RNF-SEC-01`, `INV-03`)
- Validar antes de cada `Linking.openURL`: protocolo exacto `https:`, host exacto en la *allowlist* de `platforms.allowed_host` (ej. `www.netflix.com`, `app.primevideo.com`, `www.primevideo.com`, `www.disneyplus.com`, `play.max.com`, `www.crunchyroll.com`) y rechazo explícito de `http:`, `javascript:`, `file:` o `intent:`.
- Sanitizar el parámetro de búsqueda con `encodeURIComponent` y acotar longitud.
- En Android 11+, evitar depender de `Linking.canOpenURL` dentro de Expo Go (ya que exige `<queries>` en `AndroidManifest.xml`); invocar `Linking.openURL` directamente envuelto en `try/catch` con mensaje amigable en caso de fallo.

## Consecuencias

- **Positivas:** experiencia real e inmediata desde el celular; 100 % legal (sin *scraping*); 0 callejones sin salida; preparado para conectar APIs partner futuras llenando `episode_platform_links` sin tocar la UI.
- **Negativas / Trade-offs:** para títulos no curados manualmente o provenientes de TMDB (Corte 3), la redirección aterriza en la ficha o búsqueda oficial de la plataforma en lugar del reproductor del segundo 00:00. Esto se comunica con transparencia al usuario mediante un aviso breve antes/durante la apertura.

## Evidencia / Verificación prevista

- **Pruebas unitarias (`DeepLinkResolver.test.ts`):** selección correcta de L1 → L2 → L3, sanitización de caracteres especiales (`¿`, tildes, `&`) y rechazo del 100 % de URLs fuera de la *allowlist*.
- **Validación en dispositivo físico (`SPIKE-01`):** verificación real en Android/iOS de apertura de al menos las 5 plataformas desde Expo Go.
