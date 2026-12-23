# Visión, Problema y Alcance del Producto (`producto/vision-alcance.md`)

**Producto:** Ya, ¿Qué Vemos?  
**Base de referencia:** [`00-resumen-ux-ui.md`](../00-resumen-ux-ui.md)

---

## 1. El Problema

Las personas que consumen series en descansos breves o traslados diarios en transporte público pierden tiempo valioso y sufren **fatiga de decisión** al intentar elegir qué ver desde el teléfono. Las fricciones validadas en la investigación UX/UI son:

- **Catálogos dispersos:** exceso de *scroll* saltando entre distintas aplicaciones de streaming para saber dónde está un título.
- **Tráilers automáticos y ruido visual:** audio e imágenes intrusivas al abrir las plataformas que generan estrés en momentos de desconexión.
- **Ausencia de filtro por tiempo real:** las apps actuales no responden a la pregunta concreta *"tengo 60 minutos de bus, ¿qué capítulos me alcanzan completos?"*.
- **Desconexión con recomendaciones sociales:** las series sugeridas por amigos o vistas en redes sociales quedan dispersas en chats o capturas de pantalla.

---

## 2. La Visión

**Ya, ¿Qué Vemos?** es una aplicación móvil *mobile-first* y *offline-first* diseñada para eliminar la fatiga de decisión en traslados acotados. Centraliza recomendaciones sociales, presenta la disponibilidad de cada serie **mostrando todas las plataformas** (habilitadas y `disabled`), filtra al instante qué capítulos **caben completos** en el tiempo real disponible del usuario y redirige mediante una cascada segura de *deep linking* al capítulo exacto o ficha oficial de la plataforma correspondiente, todo bajo una interfaz tranquila, de alto contraste y sin estímulos invasivos.

### Principios de producto
1. **Agilidad y eficiencia:** llevar al usuario del inicio a `Reproducir Ahora` en el menor número de interacciones posible (objetivo: `≤ 4` toques en flujo de búsqueda/recomendada).
2. **Simplicidad visual y accesibilidad:** cero *autoplay*, fondos neutros suaves (`#EDF8FF`) y alto contraste validado con personas con astigmatismo.
3. **Honestidad de disponibilidad y redirección:** no ocultar plataformas sin el título (`disabled` explícito) y no prometer *deep links* ficticios cuando una plataforma no exponga ID público de episodio.

---

## 3. Público Objetivo y Evidencia UX

| Perfil | Descripción | Evidencia base |
| --- | --- | --- |
| **User Persona principal** | **Camila Silva, 23 años** — estudiante universitaria (Talca). Trayecto diario en bus de **60 min**. Consumo **100 % móvil individual**. Busca desconectarse rápido sin estrés. | Evaluación UX/UI (`00-resumen-ux-ui.md`, §1) |
| **Validación empírica** | **Francisca Carmona, 21 años** (Temuco, 4 viajes semanales en bus de 1,5–2 h). Sesión *Think Aloud* (19 min 50 s) buscando *Dark* y eligiendo Cap. 1 en 60 min. Validó el contraste oscuro sobre claro teniendo astigmatismo. | Prueba de Usabilidad (`00-resumen-ux-ui.md`, §1 y §3) |

---

## 4. Alcance del Proyecto

### Inclusiones (dentro del alcance evolutivo)
- **Búsqueda y ficha de resultados** con sinopsis breve (2–3 líneas) integrada para decidir sin salir de la app.
- **Matriz completa de 5 plataformas soportadas en Chile (`CL`)**: Netflix, Prime Video, Disney+, Max y Crunchyroll, manteniendo visibles las no disponibles en estado `disabled`.
- **Motor de filtro por tiempo real de trayecto** (*slider* continuo + chips rápidos `30m`, `45m`, `60m`, `90m`) diferenciando capítulos completos vs. excedidos.
- **Detalle de capítulo** con etiqueta plana de plataforma, sinopsis del episodio, indicador dinámico de tiempo y jerarquía exclusiva del CTA `Reproducir Ahora`.
- **Redirección segura en cascada (*deep linking*)** hacia la app de streaming nativa o sitio HTTPS oficial.
- **Recomendaciones sociales** (listado con origen *"Vía [persona]"* y alta manual `+ Añade tu recomendación`).
- **Lista personal `Para Ver`** con persistencia local *offline-first* (`expo-sqlite`).
- **Integración progresiva de catálogo vivo** (TMDB API v3 vía BFF Proxy en Corte 3, región `CL`).

### Exclusiones explícitas
- **Reproducción embebida de video o elusión de DRM/paywalls:** la app nunca aloja ni transmite contenido audiovisual.
- **Scraping no autorizado** de Netflix, Prime Video, Disney+, Max, Crunchyroll u otras plataformas para extraer IDs internos.
- **Almacenamiento o solicitud de credenciales de streaming** (usuarios, contraseñas o sesiones de terceros).
- **Cuentas de usuario propias, backend multi-usuario o pagos/suscripciones** en el alcance actual.
- **Tráilers con reproducción automática** o publicidad intrusiva.
- **Versión de escritorio o app web pública** (enfoque 100 % *mobile-first*).

---

## 5. Criterios de Éxito

- **Validación de usuario y UX:**
  - Un usuario completa el recorrido `Inicio → Resultados → Filtro de tiempo → Capítulo Al Detalle → Reproducir Ahora` en `≤ 4` interacciones, operando con una sola mano.
  - La prueba de usabilidad confirma que el usuario distingue sin ambigüedad: (a) plataformas habilitadas vs. `disabled`, (b) capítulos que caben vs. exceden su tiempo, (c) la etiqueta plana de plataforma vs. el CTA primario `Reproducir Ahora`.
  - Contraste efectivo `≥ 4.5:1` (WCAG AA) en todo texto interactivo e informativo, conservando los pares `5.67:1`–`9.9:1` de la Guía v2.0.
- **Validación técnica y de seguridad:**
  - `100 %` de las redirecciones externas pasan por la *allowlist* HTTPS oficial antes de ejecutar `Linking.openURL`.
  - `0` secretos/API keys privadas embebidos en el cliente móvil.
  - El Corte Vertical 1 funciona de extremo a extremo en un celular físico vía Expo Go, incluso sin conexión a internet (catálogo local en SQLite).
