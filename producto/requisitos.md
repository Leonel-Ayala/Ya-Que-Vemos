# Requisitos Funcionales (`producto/requisitos.md`)

Este documento lista las necesidades validadas (`N-01` a `N-06`) y los Requisitos Funcionales (`RF-01` a `RF-12`) para **Ya, ¿Qué Vemos?**, redactados siguiendo el estándar de singularidad, no ambigüedad y verificabilidad:

> `[ID] El producto debe [comportamiento observable] cuando [condición relevante], para satisfacer [necesidad].`

---

## 1. Necesidades Derivadas de UX/UI

| ID | Necesidad | Origen en `00-resumen-ux-ui.md` |
| --- | --- | --- |
| **N-01** | Encontrar rápidamente una serie y leer su sinopsis sin abandonar la app. | Maquetas 1–2; Hallazgo 4 (H6). |
| **N-02** | Ver con claridad qué plataformas de streaming tienen el título y cuáles no. | Regla de negocio clave #1; Maqueta 2 (H4). |
| **N-03** | Filtrar con una sola mano qué capítulos caben completos en el tiempo real del trayecto. | Maqueta 3; Hallazgo 2 (H1, H6, H7, H10). |
| **N-04** | Revisar el detalle del capítulo y saltar directamente a reproducirlo en la app oficial. | Regla de negocio clave #2; Maqueta 4 (H4, H5). |
| **N-05** | Registrar y consultar recomendaciones sociales de series con su origen (*"Vía [persona]"*). | Maqueta 1; Hallazgo 3 (H2, H10). |
| **N-06** | Guardar series o capítulos en una lista local `Para Ver` disponible incluso sin señal. | Maqueta 4; notificación `"Serie guardada en Para Ver"`. |

---

## 2. Catálogo de Requisitos Funcionales (`RF-01` a `RF-12`)

| ID | Necesidad | Requisito Funcional | Fuente | Verificación Prevista |
| --- | --- | --- | --- | --- |
| **RF-01** | N-01 | El producto debe **buscar y mostrar series coincidentes por título** (búsqueda insensible a mayúsculas y tildes) cuando el usuario ingresa texto en la barra `"Ya, ¿qué buscamos?..."` desde `Inicio` o `Resultados`, para satisfacer N-01. | Maqueta 1–2 | `PBI-01` (AC-01) |
| **RF-02** | N-01 | El producto debe **mostrar el estado vacío `"No se hallaron coincidencias..."`** cuando una búsqueda no retorna resultados, sin bloquear la edición del término buscado, para satisfacer N-01. | Guía v2.0 p. 17 | `PBI-01` (AC-02) |
| **RF-03** | N-01 | El producto debe **exhibir la ficha de la serie con título, géneros, cantidad de temporadas y sinopsis breve (2 a 3 líneas)** cuando se muestran resultados de búsqueda, para satisfacer N-01. | Maqueta 2; Hallazgo 4 | `PBI-01` (AC-03) |
| **RF-04** | N-02 | El producto debe **mostrar siempre todas las plataformas de streaming configuradas (Netflix, Prime Video, Disney+, Max, Crunchyroll)** dentro de `Disponible En :` cuando se presenta una serie, marcando como `disabled` (borde punteado claro y opacidad atenuada) aquellas donde no esté disponible, para satisfacer N-02. | Regla clave #1; ADR-05 | `PBI-01` (AC-04) |
| **RF-05** | N-02 | El producto debe **permitir navegar al filtro de tiempo al tocar una plataforma habilitada y bloquear toda navegación al tocar una plataforma en estado `disabled`** (sin acción ni feedback erróneo), para satisfacer N-02. | Maqueta 2; H4 | `PBI-01` (AC-05) |
| **RF-06** | N-03 | El producto debe **permitir ajustar el tiempo disponible de trayecto mediante un *slider* continuo y chips rápidos (`30m`, `45m`, `60m`, `90m`)**, manteniendo visible el contexto persistente (`Serie • Plataforma`) y el subtítulo guía, cuando el usuario ingresa a `¿Cuánto Tiempo Tienes?`, para satisfacer N-03. | Maqueta 3; Guía p. 19; Hallazgo 2 | `PBI-02` (AC-06) |
| **RF-07** | N-03 | El producto debe **clasificar y mostrar todos los episodios de la temporada seleccionada diferenciando los que caben completos (`duración ≤ tiempo`, Verde Menta `#7DD3A5` + `▶`) de los que exceden el tiempo (`duración > tiempo`, Rojo Coral `#FF8FA3` + borde punteado, sin `▶`)** cada vez que cambia el tiempo seleccionado, para satisfacer N-03. | Maqueta 3; Guía pp. 17–18 | `PBI-02` (AC-07) |
| **RF-08** | N-04 | El producto debe **mostrar la vista `Capítulo Al Detalle` con etiqueta plana de plataforma (no interactiva), título, géneros, temporada, número de capítulo, duración exacta, sinopsis del episodio e indicador dinámico de tiempo (`"Tu tiempo alcanza"` o `"No alcanza tu tiempo"`)** cuando el usuario selecciona un capítulo de la lista, para satisfacer N-04. | Maqueta 4; Hallazgos 1 y 5 | `PBI-03` (AC-08) |
| **RF-09** | N-04 | El producto debe **resolver y abrir el enlace oficial más específico disponible (Nivel 1: capítulo exacto → Nivel 2: ficha de serie → Nivel 3: búsqueda oficial en plataforma) validado contra una *allowlist* HTTPS** cuando el usuario pulsa `Reproducir Ahora`, informando claramente el destino o nivel aplicado, para satisfacer N-04. | Regla clave #2; ADR-02 | `PBI-03` (AC-09, AC-10) |
| **RF-10** | N-05 | El producto debe **listar las series de la sección `Recomendadas` con subtítulo orientador, géneros, temporadas, duración promedio por capítulo y origen social (`"Vía [persona]"`)** cuando el usuario abre `Inicio`, para satisfacer N-05. | Maqueta 1; Hallazgo 3 | `PBI-04` (AC-11) |
| **RF-11** | N-05 | El producto debe **permitir agregar y persistir localmente una nueva recomendación social** (título, origen `"Vía..."` y nota opcional) cuando el usuario pulsa `+ Añade tu recomendación` y completa el formulario, para satisfacer N-05. | Maqueta 1; Guía p. 19; Hallazgo 3 | `PBI-04` (AC-12) |
| **RF-12** | N-06 | El producto debe **guardar la serie/capítulo en la lista local `Para Ver` y mostrar la confirmación `"Serie guardada en Para Ver"` (Verde Menta)** cuando el usuario pulsa `Guardar`, permitiendo consultarla y eliminarla posteriormente sin conexión, para satisfacer N-06. | Maqueta 4; Guía p. 8 | `PBI-05` (AC-13) |

---

## 3. Revisión de Calidad del Requisito

Todos los requisitos `RF-01` a `RF-12` satisfacen los cinco criterios de calidad adoptados:

- **Necesario:** cada RF traza directamente a una necesidad (`N-01`–`N-06`) derivada de `00-resumen-ux-ui.md`.
- **Singular:** cada requisito expresa un comportamiento verificable principal sin mezclar módulos ajenos.
- **No ambiguo:** emplea vocabulario exacto de la guía de estilo y reglas de negocio (`disabled`, `Para Ver`, `allowlist HTTPS`, `duración ≤ tiempo`, chips `30m/45m/60m/90m`).
- **Factible:** implementable con React Native + Expo, `expo-sqlite`, `Linking` nativo y TMDB vía BFF Proxy.
- **Verificable:** cada RF se vincula con criterios de aceptación concretos (`AC-01`–`AC-13`) en los PBIs del backlog.

> **Nota de alineación UX (pendiente de confirmación al aprobar el plan):** en `RF-06` se adoptan 4 chips (`30m`, `45m`, `60m`, `90m`) conforme a la Guía v2.0 p. 19, y en `RF-08` se vuelve dinámico el indicador de tiempo (`"Tu tiempo alcanza"` / `"No alcanza tu tiempo"`).
