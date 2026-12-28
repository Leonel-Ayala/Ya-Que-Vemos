# `PBI-13`: Compartir por WhatsApp / Redes (`Share` Nativo)

- **Tipo:** Feature Slice (Dominio + UI + Integración Nativa)
- **Esfuerzo estimado:** `2 pts`
- **Estado:** `Pendiente` *(planificado — numeración actualizada para no colisionar con `PBI-10` Identidad de Marca ni `PBI-11` Mis Plataformas)*
- **Requisitos e invariantes vinculados:** `RF-16`, `INV-04`, `RNF-USA-01`, `RNF-PRIV-01`
- **ADRs vinculados:** `ADR-01`
- **Rama Git prevista:** `feat/pbi-13-compartir-nativo`

---

## 1. Historia de Usuario

> **Como** usuario de **Ya, ¿Qué Vemos?**,
> **quiero** compartir rápidamente una serie, película o capítulo por WhatsApp u otra app usando el menú nativo del celular,
> **para** recomendar qué ver a mis amigos con la duración y plataforma exacta en un solo toque.

---

## 2. Alcance Técnico Previsto

- **Dominio puro (`src/domain/shareFormatter.ts`):**
  - `formatEpisodeShareMessage(...)` → ej.: `"Dark T1 Cap 1 (51 min) en Netflix — encontrado en Ya, ¿Qué Vemos?"`.
  - `formatTitleShareMessage(...)` → ej.: `"Te recomiendo Dark (Sci-Fi, 3 temporadas, ~50 min/cap) en Netflix, Disney+ — Ya, ¿Qué Vemos?"`.
  - Valida y omite enlaces inseguros (solo incluye URL HTTPS permitida si está disponible).
- **Integración nativa:** `Share.share({ message })` de React Native (cero dependencias nuevas ni permisos Android adicionales — mantiene `android.permissions: []`).
- **UI:**
  - Botón secundario `Compartir` (`≥ 48 dp`) en `Ficha de Serie / Película` (`app/series/[id].tsx`) y en `Capítulo Al Detalle` (`app/episode/[id].tsx`).
  - Feedback sutil con `FeedbackBanner` solo si ocurre un error al abrir la hoja nativa (sin interrumpir cuando el usuario cancela).

---

## 3. Criterios de Aceptación Verificables

- **`AC-PBI13-01`:** En `Capítulo Al Detalle`, pulsar `Compartir` abre la hoja nativa del sistema operativo con título, temporada/capítulo (o `"Película"`), duración en minutos, plataforma y marca `Ya, ¿Qué Vemos?`.
- **`AC-PBI13-02`:** En `Ficha de Serie / Película`, pulsar `Compartir` abre la hoja nativa con título, género/duración y la lista de plataformas legales donde está disponible en Chile (si aplica).
- **`AC-PBI13-03`:** Cancelar la hoja de compartir no muestra errores ni alertas molestas.
- **`AC-PBI13-04`:** El botón `Compartir` tiene área táctil `≥ 48 dp`, `accessibilityRole="button"` y estilo secundario que respeta `INV-04` (sin usar Azul Océano `#026897` como fondo competidor de `Reproducir Ahora`).
- **`AC-PBI13-05`:** Pruebas unitarias en `src/domain/__tests__/shareFormatter.test.ts` validan series, anime, películas y sanitización de enlaces HTTPS.
