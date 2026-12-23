# Resumen UX/UI — Ya, ¿Qué Vemos?

Documento base elaborado únicamente a partir de los textos extraídos de la Guía de Estilo v2.0, el Flujo de Maquetas y la presentación de Evaluación UX/UI y Rediseño (Leonel Ayala · Sebastián Silva, Ingeniería Civil Informática · UCM, nov–dic 2026).

---

## 1. Propósito de la app y público objetivo

### Propósito y propuesta de valor
**Ya, ¿Qué Vemos?** es una aplicación móvil diseñada para **eliminar la fatiga de decisión** y optimizar el tiempo del usuario al elegir qué contenido ver durante sus momentos de descanso o trayectos diarios.

Fricciones que resuelve:
- **Catálogos dispersos:** evita el exceso de *scroll* saltando entre distintas plataformas de streaming.
- **Tráilers automáticos:** elimina el audio intrusivo y estímulos invasivos al abrir la app.
- **Fatiga de decisión:** ofrece filtrado según el **tiempo real disponible** del usuario, mostrando qué capítulos caben completos en su trayecto.
- **Desconexión con recomendaciones sociales:** centraliza series sugeridas por amigos o vistas en redes sociales (ej. *"Vía Fran"*, *"Vía Fabiola"*, *"Vía Camilo"*).
- **Redirección directa:** lleva al usuario al reproductor nativo o sitio oficial seguro en la menor cantidad de interacciones posible.

### Principios de diseño
1. **Agilidad y Eficiencia:** llegar al contenido en el mínimo de interacciones, respetando ventanas de tiempo acotadas.
2. **Simplicidad Visual:** cero elementos invasivos (sin reproducción automática de tráilers) para evitar fatiga visual y sensorial.

### Público objetivo y evidencia de usuario
- **User Persona:** **Camila Silva, 23 años** — estudiante universitaria (Talca).
  - Trayecto diario en bus: **60 min**.
  - Consumo: **100 % móvil individual**.
  - Motivación: desconectarse rápido en traslados acotados.
- **Prueba de usabilidad (Protocolo Think Aloud):** realizada con **Francisca Carmona, 21 años** (estudiante en Temuco, 4 viajes semanales en bus de 1,5 a 2 h; sesión por Discord de 19 min 50 s; escenario: buscar *Dark* y reproducir Cap. 1 con 60 min disponibles).
  - **Validación de accesibilidad:** la usuaria reportó astigmatismo y valoró positivamente el contraste oscuro sobre claro (*"El contraste oscuro con claro resulta muy bueno... tengo astigmatismo y lo vi clarito"*).

### Resumen de evaluación heurística (10 principios de Nielsen)
Antes del rediseño: **3 Cumple · 4 Parcial · 3 Vulnerada**.

| Heurística | Estado inicial | Notas clave |
| --- | --- | --- |
| H1 — Visibilidad del estado | Parcial | Mejorado con codificación cromática e indicadores `▶` / borde punteado en filtro de tiempo. |
| H2 — Sistema y mundo real | Cumple | Microcopia refinada en Maqueta 1 para mayor claridad. |
| H3 — Control y libertad | Cumple | Navegación `< Volver` consistente entre vistas. |
| H4 — Consistencia y estándares | Vulnerada | Corregida jerarquía de botones (Maqueta 4) y estado `disabled` en plataformas (Maqueta 2). |
| H5 — Prevención de errores | Parcial | Corregido en Maqueta 4 (badge de plataforma plano, sin apariencia de botón). |
| H6 — Reconocer vs. recordar | Vulnerada | Agregado contexto persistente (`Dark · Netflix`) y sinopsis integrada en Resultados y Detalle. |
| H7 — Flexibilidad y eficiencia | Vulnerada | Agregados chips rápidos de tiempo para uso con una sola mano (Ley de Fitts). |
| H8 — Diseño minimalista | Cumple | Mantenido con fondos neutros y sin tráilers automáticos. |
| H9 — Recuperación de errores | Parcial | — |
| H10 — Ayuda y documentación | Parcial | Agregado subtítulo orientador bajo la barra de tiempo y bajo *Recomendadas*. |

---

## 2. Pantallas principales, flujos y componentes clave

### Pantallas principales (Maquetas 1–4)

1. **Maqueta 1 — Inicio (`Ya, ¿Qué Vemos?`)**
   - Encabezado con nombre de la app.
   - Barra de búsqueda (`"Ya, ¿qué buscamos?..."`).
   - Sección **`Recomendadas`** con subtítulo explicativo: *"Series que te sugirieron amigos o viste en redes"*.
   - Lista de tarjetas de series recomendadas (título, géneros, temporadas, duración aproximada por capítulo y origen social: *"Vía Fran"*, *"Vía Fabiola"*, *"Vía Camilo"*).
   - Botón flotante / acción `+` con microcopia explícita **`Añade tu recomendación`** / **`+ Añade Tu Recomendación`** (reemplaza el ambiguo *"+ Agregar Recomendación"*).
   - Feedback de estado previsto: *"Función no disponible en prueba"* (cuando se pulsa una acción aún fuera del alcance del prototipo).

2. **Maqueta 2 — Resultados (`< Volver` · `Resultados`)**
   - Input de búsqueda con término activo (ej. `Dark...`).
   - Ficha de serie con título, géneros, cantidad de temporadas y **sinopsis breve (2 a 3 líneas)** integrada para evitar salir de la app a buscar en Google.
   - Sección **`Disponible En :` / `Elige Plataforma`** mostrando **todas** las plataformas contempladas (ej. `Netflix` habilitada y `Prime` en estado `disabled` con borde punteado claro).
   - Estado vacío / error previsto: *"No se hallaron coincidencias..."*.

3. **Maqueta 3 — Filtro de tiempo (`< Volver` · `¿Cuánto Tiempo Tienes?`)**
   - Encabezado de contexto persistente: serie y plataforma elegidas (ej. `Dark • Netflix`) + `Temporada 1`.
   - Subtítulo guía: *"Ajusta el tiempo de tu trayecto para ver qué capítulos caben completos"*.
   - Control deslizante (*slider*) de duración del viaje + **chips de selección rápida** (30 Min / 60 Min / 90 Min en maquetas; la Guía de Estilo v2.0 también sugiere incorporar 45m).
   - Sección **`Te alcanzan:`** con lista clicable de episodios (ej. `Cap 1 • 45 min`, `Cap 2 • 50 min`, `Cap 3 • 70 min`, `Cap 4 • 40 min`) diferenciando visualmente los que **caben completos** (Verde Menta `#7DD3A5` + indicador `▶`) de los que **no alcanzan** (Rojo Coral `#FF8FA3` con borde punteado).

4. **Maqueta 4 — Detalle de capítulo (`< Volver` · `Capítulo Al Detalle`)**
   - Indicador plano de plataforma (ej. `Netflix`, **sin** apariencia de botón para prevenir errores — H5).
   - Título de la serie, géneros, temporada, número de capítulo y duración exacta (ej. `Temporada 1 • Cap 2`, `50 Minutos`).
   - Sinopsis específica del episodio.
   - Insignia de compatibilidad de tiempo (ej. `"Tu tiempo alcanza"`).
   - Acciones con jerarquía clara:
     - **CTA primario:** `Reproducir Ahora` (relleno sólido Azul Océano `#026897` + texto Blanco Hielo `#EDF8FF`).
     - **Acción secundaria:** `Guardar` (menor peso visual; muestra notificación `"Serie guardada en Para Ver"`).
   - Al confirmar reproducción: redirección directa hacia la plataforma y capítulo (en prototipo: `"Redirigiendo a Netflix · Cap. 1–4"`).

### Flujo principal de usuario
```text
Inicio (buscar título o elegir de Recomendadas)
  → Resultados (leer sinopsis + elegir plataforma disponible; no disponibles visibles en disabled)
    → ¿Cuánto Tiempo Tienes? (ajustar slider o chip rápido → ver capítulos que caben completos)
      → Capítulo Al Detalle (leer sinopsis del episodio + verificar "Tu tiempo alcanza")
        ├─ Reproducir Ahora → Deep link al capítulo exacto en la app de streaming
        └─ Guardar → Notificación "Serie guardada en Para Ver"
```

### Rediseños aplicados (Hallazgos 1–5 de la evaluación)
1. **Jerarquía invertida (Maqueta 4 · H4):** `Guardar` antes eclipsaba a `Reproducir Ahora`; ahora Azul Océano sólido se reserva exclusivamente al CTA primario.
2. **Filtro de tiempo (Maqueta 3 · H1, H6, H7, H10):** se añadió *affordance* clara (Verde Menta con `▶` vs. Coral punteado), chips rápidos (Ley de Fitts), contexto visible (`Dark • Netflix`) y subtítulo orientador.
3. **Microcopia clara (Maqueta 1 · H2, H10):** `Agregar Recomendación` → `Añade tu recomendación` / `+ Añade Tu Recomendación` + subtítulo bajo `Recomendadas`.
4. **Sinopsis y estado de plataforma (Maqueta 2 · H4, H6):** sinopsis integrada para no salir de la app y plataforma no disponible (`Prime`) visible con borde punteado en estado desactivado.
5. **Prevención de errores (Maqueta 4 · H5):** etiqueta `Netflix` en estilo plano (no botón) + sinopsis por episodio.

### Componentes clave reutilizables
- Barra superior de navegación con `< Volver` y título de vista.
- Barra de búsqueda (`"Ya, ¿qué buscamos?..."`).
- Tarjeta de serie recomendada (título, géneros, temporadas, duración promedio, etiqueta *"Vía [persona]"*).
- Botón de acción `+` / `Añade tu recomendación`.
- Selector de plataforma con dos estados: **habilitada** y **`disabled`** (borde punteado claro).
- Control de tiempo compuesto (*slider* continuo + chips de selección rápida).
- Ítem/fila clicable de episodio con dos estados semánticos (disponible en tiempo vs. excede tiempo).
- Badge/etiqueta informativa plana (plataforma, `"Tu tiempo alcanza"`, estado de sistema).
- Par de botones primario (`Reproducir Ahora`) / secundario (`Guardar`).
- Toast / mensaje de sistema (`"Serie guardada en Para Ver"`, `"No se hallaron coincidencias..."`, `"Redirigiendo a..."`, `"Función no disponible en prueba"`).

---

## 3. Reglas visuales de la guía de estilo (v2.0)

### Paleta de colores

**Principales**
| Rol | Nombre | Hex | Uso previsto |
| --- | --- | --- | --- |
| Principal 1 | Azul Océano | `#026897` | Navbar, navegación y **exclusivamente** CTA primario (`Reproducir Ahora`). |
| Principal 2 | Cyan Claro | `#94EBFF` | Acentos luminosos, fondos de input/destacados con texto Azul Medianoche. |

**Secundarios (semánticos / sistema)**
| Rol | Nombre | Hex | Uso previsto |
| --- | --- | --- | --- |
| Correcto / Éxito | Verde Menta | `#7DD3A5` | Insignias de éxito, confirmación (`Serie guardada en Para Ver`), episodios que caben en el tiempo. |
| Advertencias / Consejos | Amarillo Arena | `#FDE047` | Avisos preventivos y consejos del sistema. |
| Errores / No Disponible | Rojo Coral | `#FF8FA3` | Errores, sin coincidencias y episodios que exceden el tiempo disponible (con borde punteado). |
| Informaciones / Extras | Lila Suave | `#BDB2FF` | Mensajes informativos y sugerencias extra. |

**Neutros**
| Rol | Nombre | Hex | Uso previsto |
| --- | --- | --- | --- |
| Neutral Claro | Blanco Hielo | `#EDF8FF` | Fondos de tarjetas, bloques de series y contenedores no críticos (evita blanco puro). |
| Neutral Oscuro | Azul Medianoche | `#033349` | Texto principal sobre fondos claros y neutros (evita negro puro). |

### Contrastes verificados en la Guía de Estilo
| Fondo / Texto | Ratio | Ejemplo de uso |
| --- | --- | --- |
| Azul Océano (`#026897`) / Blanco Hielo (`#EDF8FF`) | `5.67:1` | Navbar, botón `Reproducir Ahora` |
| Blanco Hielo (`#EDF8FF`) / Azul Océano (`#026897`) | `5.67:1` | Texto de acento / enlaces |
| Cyan Claro (`#94EBFF`) / Azul Medianoche (`#033349`) | `9.9:1` | Input de búsqueda y sección `Recomendadas` |
| Verde Menta (`#7DD3A5`) / Azul Medianoche (`#033349`) | `7.45:1` | Mensaje `Serie guardada en Para Ver` / disponibles |
| Rojo Coral (`#FF8FA3`) / Azul Medianoche (`#033349`) | `6.17:1` | Alertas / no disponibles |

### Tipografía
| Rol | Familia | Tamaño | Peso | Uso |
| --- | --- | --- | --- | --- |
| Display | Montserrat | `32px – 36px` | Bold | Título principal en inicio, eslogan o nombre junto al logo. |
| Títulos | Montserrat | `20px – 24px` | Semi-bold / Bold | Encabezados de secciones internas, filtros y nombre de serie en ficha. |
| Cuerpo | Roboto | `14px – 16px` | Regular | Párrafos, sinopsis de series y descripciones de episodios. |
| Etiqueta | Roboto | `12px` | Medium | Duración de episodios, plataforma, metadatos e indicadores de tiempo. |
| Botón de acción | Roboto | `14px` | Bold | Texto de CTAs (`Reproducir Ahora`). |

*(Licencias: Montserrat — Open Font; Roboto — SIL Open Font License).*

### Reglas DO / DON'T de estilo
- **DO:** Usar Blanco Hielo (`#EDF8FF`) como fondo de tarjetas y contenedores de contenido habitual. **DON'T:** Usar colores semánticos (Verde Menta, Rojo Coral, etc.) como fondo completo de tarjetas.
- **DO:** Garantizar alto contraste con Azul Medianoche (`#033349`) sobre Blanco Hielo (`#EDF8FF`). **DON'T:** Usar Cyan Claro (`#94EBFF`) o gris claro para texto sobre Blanco Hielo (`#EDF8FF`).
- **DO:** Reservar los colores secundarios únicamente para *badges*, avisos de tiempo y estados del sistema. **DON'T:** Usar Azul Océano (`#026897`) para mensajes de éxito o error.
- **DO:** Reservar relleno sólido Azul Océano (`#026897`) con texto Blanco Hielo (`#EDF8FF`) **exclusivamente** para el botón `Reproducir Ahora`. **DON'T:** Poner bordes o sombras de botón en etiquetas meramente informativas (ej. `Netflix` en Maqueta 4).
- **DO:** Señalizar interactividad y disponibilidad en listas clicables de episodios con `>` o `▶` + Verde Menta (`#7DD3A5`) para disponibles y Rojo Coral (`#FF8FA3`) con **borde punteado** para no disponibles.

### Espaciados, ergonomía táctil y detalles pendientes
- **Lineamientos cualitativos documentados:**
  - Áreas táctiles amplias optimizadas para uso **con una sola mano** en transporte público.
  - Los controles continuos (*sliders*) siempre deben complementarse con **chips aceleradores de un toque**.
  - Sinopsis concisas de **2 a 3 líneas** en fichas de resultados.
  - Encabezado de contexto persistente al cambiar de vista (ej. `Dark • Netflix`).
  - Microcopia explícita con verbos de acción orientados a la tarea (evitar ambigüedad).
- **Nota sobre valores numéricos no especificados en texto:** los documentos extraídos **no** detallan escala exacta de espaciados (`px`/`dp`), *grid*, radios de borde (`border-radius`), sombras, grosor exacto de bordes punteados, opacidad exacta del estado `disabled`, ni librería/tamaño de iconografía. **Pendiente de verificar en el archivo `.penpot`.**

---

## 4. Reglas de negocio clave

1. **Visibilidad obligatoria de todas las plataformas de streaming (estado `disabled`):**
   - En la vista de resultados (`Disponible En :`), la app **debe mostrar siempre todas las plataformas de streaming contempladas**.
   - Si un título no está disponible en una plataforma (como `Prime` para *Dark* en las maquetas), **no se oculta**: se muestra visualmente en estado **`disabled`** (atenuada / desactivada y con borde punteado claro).
   - *(El listado definitivo y completo de plataformas soportadas no figura en estos 3 documentos; en las maquetas aparecen `Netflix` y `Prime` como ejemplo).*

2. **Redirección directa (*deep link*) al capítulo exacto:**
   - Al pulsar **`Reproducir Ahora`** en la vista de detalle del capítulo, la intención funcional es **redirigir mediante *deep link*** directamente al **reproductor nativo** (o sitio oficial seguro como respaldo) en el **capítulo/episodio exacto** de la app de streaming correspondiente (ej. *"Redirigiendo a Netflix · Cap. 1–4"*).
   - No se documentan aún esquemas de URL específicos ni comportamiento de *fallback* técnico por sistema operativo (iOS/Android) si la app no está instalada.

3. **Filtrado por tiempo real completo (no truncado):**
   - El motor de filtro evalúa qué capítulos **caben completos** dentro del tiempo seleccionado por el usuario (slider + chips rápidos).
   - Los capítulos que no caben siguen siendo visibles (para mantener conciencia del orden de la temporada), diferenciados visualmente en Rojo Coral con borde punteado y sin `▶`.

4. **Sin contenido multimedia invasivo:**
   - Prohibido reproducir tráilers automáticamente o emitir audio intrusivo al entrar a la app o a una ficha.

5. **Decisión informada sin abandonar la app:**
   - Mostrar sinopsis breve tanto en la ficha de serie (Resultados) como en el detalle de capítulo, para evitar búsquedas externas.

6. **Trazabilidad social de recomendaciones:**
   - Las series en la sección `Recomendadas` muestran su origen (ej. *"Vía Fran"*, *"Vía Fabiola"*, *"Vía Camilo"*).

7. **Discrepancias menores detectadas entre fuentes (para alinear antes de implementar):**
   - **Chips de tiempo rápido:** Guía de Estilo v2.0 (p. 19) menciona **`30m, 45m, 60m, 90m`**; Flujo de Maquetas (pp. 9–11) y PPTX (diap. 6) muestran **`30 Min, 60 Min, 90 Min`**.
   - **Capitalización del botón de recomendación:** Guía v2.0 usa `Añade tu recomendación`; PPTX usa `+ Añade Tu Recomendación`.
   - **Lista de plataformas:** los 3 documentos solo ejemplifican `Netflix` y `Prime`.
   - **Comportamiento al tocar un capítulo que no cabe en el tiempo:** en el Flujo de Maquetas (p. 14) existe una pantalla de detalle para `Cap 3 • 70 min` donde incluso aparece el texto `"Tu tiempo alcanza"` (posible copia de plantilla en maqueta), mientras que la Guía v2.0 distingue visualmente los episodios no disponibles. Conviene definir si el aviso debe cambiar dinámicamente a `"No alcanza tu tiempo"` / advertencia amarilla o coral.

---

## 5. Fuentes consultadas

Archivos procesados mediante extracción de texto en Python (`pypdf` y `python-pptx`), ubicados en `c:\Users\leone\Desktop\U 2026\Segundo Semestre\Taller UX UI`:

1. `Guia de Estilo Actualizada Ya,¿Qué Vemos.pdf` — 19 páginas, 11 529 caracteres extraídos.
2. `Flujo de Maquetas - Maquetas.pdf` — 24 páginas, 2 697 caracteres extraídos. *(Nota: las páginas 2–6 y 16–24 no contenían texto extraíble; corresponden probablemente a vistas gráficas/conectores de flujo sin capa de texto).*
3. `Ya, ¿Qué Vemos_ — Evaluación UX_UI y Rediseño.pptx` — 11 diapositivas, 4 284 caracteres extraídos.

*(Se ignoraron intencionalmente los archivos `.penpot`, la copia `.pptx.pptx` y los demás entregables de la carpeta. Valores visuales exactos como espaciados, radios, sombras, estilos de íconos y opacidad `disabled` quedan pendientes de verificar en el `.penpot` cuando se pase a diseño técnico/implementación).*
