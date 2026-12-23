# Atributos de Calidad, Seguridad y Restricciones (`producto/calidad-seguridad.md`)

Este documento define los Requisitos No Funcionales (**RNF**), las Restricciones (**RES**) y la revisión de exposición, privacidad y desarrollo seguro aplicables a **Ya, ¿Qué Vemos?**.

---

## 1. Atributos de Calidad y Seguridad (RNF)

| ID | Tipo | Condición | Respuesta Requerida | Medida / Prueba Explícita | Fuente |
| --- | --- | --- | --- | --- | --- |
| **RNF-PERF-01** | Rendimiento | Búsqueda local y recálculo de capítulos al mover el *slider* o tocar un chip rápido. | Actualizar resultados y clasificación visual sin congelar la UI ni recargar la pantalla. | **p95 ≤ 150 ms** en consultas SQLite locales; **≤ 800 ms** en búsqueda remota (Corte 3); recálculo en memoria fluido (~60 fps). | N-01, N-03 |
| **RNF-ACC-01** | Accesibilidad | Renderizado de textos, botones, chips y estados (`disabled`, disponible, error). | Respetar los pares de alto contraste de la Guía v2.0 y comunicar estados a lectores de pantalla (`accessibilityState`, `accessibilityLabel`). | Contraste **≥ 4.5:1** (WCAG AA) — preservando pares validados `5.67:1` a `9.9:1`; test automatizado verifica `accessibilityState={{ disabled: true }}` en plataformas/elementos inactivos. | Guía v2.0 pp. 7–8; prueba astigmatismo |
| **RNF-USA-01** | Usabilidad / Ergonomía | Uso móvil con una sola mano en transporte público. | Áreas táctiles amplias y aceleradores de un toque junto al *slider*; mínimo recorrido hasta reproducción. | Touch targets **≥ 48 × 48 dp**; flujo principal `Inicio → Reproducir Ahora` en **≤ 4 toques**. | Guía v2.0 p. 19; Camila Silva |
| **RNF-USA-02** | Simplicidad visual | Apertura de la app y navegación entre pantallas. | Prohibir tráilers automáticos, videos embebidos o audio intrusivo. | **0** componentes `<Video>`/`autoplay` en el árbol de vistas; verificación en revisión de código. | Guía v2.0 p. 2 |
| **RNF-SEC-01** | Seguridad (Deep Links) | Usuario pulsa `Reproducir Ahora` para abrir una URL externa. | Validar protocolo (`https:`), host exacto contra *allowlist* oficial por plataforma y sanitizar parámetros de búsqueda (`encodeURIComponent`) antes de invocar `Linking.openURL`. | Suite unitaria de `DeepLinkResolver`: **100 %** de URLs con `http:`, `javascript:`, `file:` o dominio no autorizado son rechazadas. | ADR-02 |
| **RNF-SEC-02** | Seguridad (Secretos e Inyección) | Acceso a datos locales (SQLite) y futuras APIs externas (TMDB). | Usar consultas parametrizadas (`?`) en `expo-sqlite` para impedir SQL injection; **nunca** incrustar API keys privadas en el bundle móvil (uso obligatorio de BFF Proxy HTTPS). | Revisión estática sin llaves en `.ts/.tsx/.env` versionado; **0** concatenaciones SQL dinámicas con input de usuario. | OWASP MASVS |
| **RNF-PRIV-01** | Privacidad | Instalación y ejecución de la app en el celular. | Operar bajo principio de mínimo privilegio: no solicitar cámara, contactos, micrófono, ubicación GPS ni credenciales de cuentas de streaming. | Permisos del manifiesto limitados a conectividad básica (`INTERNET`); **0** PII sensible recolectada. | Mínimo privilegio |
| **RNF-OFF-01** | Resiliencia Offline | Trayecto en bus sin conexión o señal intermitente. | Mantener operativas `Recomendadas`, `Para Ver`, búsqueda y filtro de tiempo sobre el catálogo local/cacheado en SQLite. | Prueba en modo avión: flujo completo de Corte 1 y Corte 2 opera sin errores ni bloqueos (solo la redirección externa requiere red/app destino). | ADR-04 |

---

## 2. Restricciones del Proyecto (RES)

| ID | Tipo | Condición | Respuesta Requerida | Medida / Prueba Explícita | Fuente |
| --- | --- | --- | --- | --- | --- |
| **RES-01** | Legal / Técnica | Integración con plataformas de streaming. | No reproducir video embebido, no eludir DRM ni *paywalls*, y no hacer *scraping* automatizado no autorizado para extraer IDs de episodios. | 100 % de enlaces provienen de seed curado, API autorizada o patrón de búsqueda oficial HTTPS. | ADR-02, ADR-03 |
| **RES-02** | Marca / Diseño | Implementación de UI. | Respetar paleta exacta, tipografías (`Montserrat`, `Roboto`) y reglas DO/DON'T de la Guía de Estilo v2.0 (Azul Océano `#026897` exclusivo para CTA `Reproducir Ahora` y navegación). | Auditoría contra tokens `theme/tokens.ts` y verificación visual de Maquetas 1–4. | `00-resumen-ux-ui.md` §3 |
| **RES-03** | Operativa (Pruebas) | Desarrollo y validación en Windows. | El Corte Vertical 1 debe ser ejecutable y testeable en un celular físico (Android/iOS) usando Expo Go sin requerir macOS ni compilación nativa por cada cambio. | Arranque reproducible con `npx expo start` / `--tunnel` documentado en `SPIKE-01`. | ADR-01 |

---

## 3. Revisión de Exposición, Privacidad y Desarrollo Seguro

| Elemento de Información | ¿Se Necesita? | Riesgo Asociado | Tratamiento y Control Estricto |
| --- | --- | --- | --- |
| **Credenciales de Netflix / Prime / Disney+ / Max / Crunchyroll** | No | Compromiso de cuentas de terceros (crítico). | **Prohibido** solicitarlas o almacenarlas. La app solo delega la apertura mediante `Linking.openURL`. |
| **API Key de TMDB (Corte 3)** | Sí (en servidor) | Robo de cuota y abuso de API si se incluye en el APK/IPA. | **Nunca** se incluye en el bundle móvil. Reside únicamente como variable de entorno secreta en el BFF Proxy (con *rate limiting* y caché). |
| **RUT, correo, teléfono o ubicación GPS** | No | Exposición innecesaria de datos personales (PII). | Excluidos del producto. La región inicial (`CL`) es un parámetro configurable sin rastreo GPS. |
| **Recomendaciones sociales (`"Vía Fran"`) y lista `Para Ver`** | Sí (local) | Exposición accidental si se sincroniza sin control. | Se almacenan exclusivamente en la base `expo-sqlite` local del dispositivo; sin envío a servidores de terceros. |
| **URLs de *deep link* y parámetros de búsqueda** | Sí | *Open Redirect*, esquemas maliciosos (`javascript:`, `intent://`) o inyección en query. | Validación estricta por *allowlist* de dominios HTTPS oficiales + `encodeURIComponent` en `DeepLinkResolver`. |
| **Texto de búsqueda ingresado por usuario** | Sí | SQL injection en SQLite local o XSS en caso de render web futuro. | Consultas parametrizadas (`?`) en `expo-sqlite` y renderizado nativo de React Native sin evaluación dinámica (`eval`). |
