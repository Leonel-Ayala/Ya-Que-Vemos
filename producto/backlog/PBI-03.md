# PBI-03: Detalle de Capítulo y Redirección Segura en Cascada (`Reproducir Ahora`)

## 1. Definición del Ítem
- **ID:** `PBI-03`
- **Título:** Vista `Capítulo Al Detalle` y *Deep Linking* Seguro (Cascada L1 → L2 → L3)
- **Corte Vertical:** **Corte 1 (MVP E2E)**
- **Historia de Usuario (Valor):** *HU-03 — Como usuario que ya eligió un capítulo que cabe en su viaje, quiero leer su sinopsis y pulsar `Reproducir Ahora` para saltar directamente al capítulo (o la ficha/búsqueda oficial más precisa disponible) en la app de streaming correspondiente.*
- **Evidencia y Necesidad:** Derivado de Maqueta 4, Hallazgos 1 y 5 (H4, H5) y regla clave #2 → Satisface `N-04`.
- **Estado Actual:** **Implementado (Corte Vertical 1 — listo para pruebas en celular).** Verificado con `tsc --noEmit` y tests de `DeepLinkResolver` (cascada L1→L2→L3 y *allowlist* HTTPS).

## 2. Alcance
- **Incluye:**
  - Servicio puro `DeepLinkResolver` (`ADR-02`): cascada **Nivel 1** (`episode_deep_url` verificado) → **Nivel 2** (`series_deep_url`) → **Nivel 3** (`search_url_template` HTTPS oficial) + validación estricta contra *allowlist* (`https:` y host exacto) + `encodeURIComponent`.
  - Pantalla `Capítulo Al Detalle` (`< Volver`):
    - Etiqueta plana de plataforma (sin bordes ni sombra de botón — H5).
    - Título, géneros, `Temporada X • Cap Y`, duración exacta y sinopsis del episodio.
    - Indicador dinámico de tiempo: **`"Tu tiempo alcanza"`** (Verde Menta) si `duration <= selectedMinutes`, o **`"No alcanza tu tiempo"`** (Rojo Coral) si la excede.
    - Jerarquía visual corregida (Hallazgo 1): **`Reproducir Ahora`** como único botón sólido Azul Océano (`#026897`) con texto Blanco Hielo (`#EDF8FF`); botón secundario `Guardar` con menor peso visual (su persistencia completa entra en `PBI-05`).
  - Aviso breve / toast transparente indicando el destino/nivel aplicado (ej. `"Abriendo Dark en Netflix · T1 Cap. 2"`).
  - Tests unitarios completos de `DeepLinkResolver` (incluyendo pruebas de rechazo ante URLs maliciosas `http:`, `javascript:`, host falso).
- **No Incluye:**
  - Persistencia real de la lista `Para Ver` al pulsar `Guardar` (`PBI-05`).
  - Integración con APIs comerciales de *deep linking* pagadas.

## 3. Requisitos y Aceptación
- **Requisitos Satisfechos:** `RF-08`, `RF-09`, `RNF-SEC-01`, `RNF-USA-02`, `RNF-ACC-01`
- **Criterios de Aceptación:**
  - **AC-08 (Jerarquía visual y badge dinámico):** *Dado* un capítulo seleccionado con `duration_min = 50` y `selectedMinutes = 60`, *cuando* abre `Capítulo Al Detalle`, *entonces* la etiqueta `Netflix` es plana (no botón), aparece `"Tu tiempo alcanza"` en Verde Menta, y `Reproducir Ahora` es el único botón sólido Azul Océano; si `selectedMinutes = 30`, *entonces* el aviso cambia a `"No alcanza tu tiempo"`.
  - **AC-09 (Cascada L1 → L2 → L3):** *Dado* un episodio con `episode_deep_url` verificado, *cuando* se pulsa `Reproducir Ahora`, *entonces* resuelve **Nivel 1**; si solo tiene `series_deep_url`, resuelve **Nivel 2**; si no tiene ninguno, resuelve **Nivel 3** (búsqueda oficial HTTPS con el título sanitizado).
  - **AC-10 (Seguridad *allowlist* — `INV-03`):** *Dada* una URL con protocolo `http:`, `javascript:`, `intent:` o dominio fuera de `platforms.allowed_host`, *cuando* `DeepLinkResolver` la evalúa, *entonces* la rechaza y nunca llama a `Linking.openURL`.

## 4. Justificación de Priorización
- **Valor:** Cierra el **Corte Vertical 1** de extremo a extremo llevando al usuario hasta su app de streaming.
- **Aprendizaje:** Permite comprobar en celular real la transición *app-to-app* y validar la claridad del aviso de cascada cuando no existe L1.
- **Riesgo:** Bloquea riesgos de *open redirect* / esquemas inseguros desde el primer release (`RNF-SEC-01`).
- **Dependencias:** Requiere `SPIKE-01` y `PBI-02`.
- **Estimación Preliminar:** `3 Puntos de Historia`.
