# Propuesta de Stack Tecnológico Mobile-First (`docs/stack-tecnologico.md`)

**Producto:** Ya, ¿Qué Vemos?  
**Entorno de desarrollo del equipo:** Windows (con necesidad de probar en celular físico desde el inicio).

---

## 1. Stack Seleccionado

| Capa | Tecnología Elegida | Propósito y Justificación |
| --- | --- | --- |
| **Framework Móvil** | **React Native + Expo (Managed Workflow)** | Un solo código base para Android e iOS con APIs nativas listas (`Linking`, `expo-sqlite`, fuentes). Permite probar en celular real desde el Día 1 con **Expo Go**. |
| **Lenguaje** | **TypeScript (`strict: true`)** | Tipado fuerte para el motor de filtro de tiempo, contratos de `CatalogRepository`, estados de plataforma (`available` / `disabled`) y `DeepLinkResolver`. |
| **Navegación** | **Expo Router** | Navegación nativa basada en archivos (`index`, `results`, `time-filter`, `episode/[id]`), manejo nativo de botón atrás (`< Volver`) y soporte de rutas tipadas. |
| **Estilos y Tokens** | **`StyleSheet` nativo + `theme/tokens.ts`** | Cero sobrecarga de compilación; traduce directamente los colores, tipografías y reglas DO/DON'T de la Guía de Estilo v2.0. |
| **Tipografía** | **`@expo-google-fonts/montserrat` + `@expo-google-fonts/roboto`** | Carga offline de `Montserrat` (Display/Títulos) y `Roboto` (Cuerpo/Etiquetas/Botones) sin depender de fuentes del sistema. |
| **Controles UI clave** | **`@react-native-community/slider`** | *Slider* nativo fluido (60 fps) complementado con chips táctiles de un toque (`30m`, `45m`, `60m`, `90m`). |
| **Persistencia Local** | **`expo-sqlite`** | Base relacional embebida, *offline-first* y compatible de serie con Expo Go; soporta consultas parametrizadas seguras para catálogo local, `Recomendadas` y `Para Ver`. |
| **Deep Linking** | **`Linking` (`react-native`) / `expo-linking`** | Apertura segura de Universal Links / App Links HTTPS hacia Netflix, Prime Video, Disney+, Max y Crunchyroll con *allowlist* estricta (`ADR-02`). |
| **Catálogo Remoto (Corte 3)** | **TMDB API v3 vía BFF Proxy** (Cloudflare Workers / Vercel Edge) | Datos de series, temporadas, duración de episodios y `watch/providers` para `CL`, sin exponer API keys en el binario móvil (`ADR-03`). |
| **Testing** | **Jest + `@testing-library/react-native`** | Pruebas unitarias de lógica pura (`TimeFilterEngine`, `DeepLinkResolver`, *allowlist*) y pruebas de componentes (estado `disabled`, contraste/accesibilidad). |

---

## 2. Comparativa de Alternativas Mobile-First

| Criterio | React Native + Expo (Elegido) | Flutter | PWA (Web Móvil) | React Native CLI Puro |
| --- | --- | --- | --- | --- |
| **Prueba en celular desde el Día 1 (Windows)** | **Excelente** — QR con **Expo Go** + *Fast Refresh* sin compilar APK ni usar macOS. | Buena en Android por USB, pero requiere SDK Dart/Android Studio y no permite probar iOS desde Windows. | Buena en navegador, pero sin ciclo real de app nativa. | **Alta fricción** — exige Android Studio, Gradle y SDKs desde el Día 1. |
| **Deep linking real a apps de streaming** | **Excelente** — Universal Links / App Links nativos reales vía `Linking.openURL`. | Excelente. | **Limitada** — navegadores móviles suelen bloquear o degradar redirecciones app-to-app. | Excelente. |
| **Offline-first en bus (`SQLite`)** | **Excelente** — `expo-sqlite` nativo incluido en Expo Go. | Excelente. | Limitada (cuotas/evicción de IndexedDB en iOS Safari). | Excelente. |
| **Curva de aprendizaje del equipo** | **Baja** — reaprovecha experiencia previa en React/JS/TS (presente en el equipo). | Media (nuevo lenguaje Dart). | Baja. | Alta (mantenimiento nativo Gradle/Xcode). |

---

## 3. Cómo Probar en tu Celular desde el Día 1

Esta es la razón principal de elegir **Expo (Managed Workflow)**:

1. **Instala Expo Go** en tu celular (disponible gratis en Google Play Store y Apple App Store).
2. **Arranca el servidor local** desde la carpeta de la app (en Windows, sin necesidad de Android Studio ni Xcode):
   ```bash
   npx expo start
   ```
3. **Escanea el código QR** que aparece en la terminal (con la cámara en iOS o desde Expo Go en Android).
4. **Si el Wi-Fi de casa/universidad bloquea la conexión LAN:** ejecuta:
   ```bash
   npx expo start --tunnel
   ```
   *(Crea un túnel seguro temporal que conecta tu celular aunque esté en datos móviles).*
5. **Iteración instantánea:** cada cambio guardado en `.tsx/.ts` se refleja en segundos en tu celular (*Fast Refresh*).
6. **Pruebas reales de *deep linking*:** desde tu celular físico podrás pulsar `Reproducir Ahora` y comprobar directamente cómo se abren Netflix, Prime Video, Disney+, Max o Crunchyroll (o el navegador oficial si no tienes la app instalada).

### Cuándo pasar a Development Build / EAS Build (Corte 4)
Solo será necesario abandonar Expo Go y generar un `.apk` instalable propio (`eas build --profile preview`) cuando:
- Se requiera configurar `<queries>` explícitos en `AndroidManifest.xml` para usar `Linking.canOpenURL` en Android 11+, o
- Se quiera distribuir un instalable independiente para pruebas de usabilidad externas sin Expo Go.

---

## 4. Buenas Prácticas de Seguridad Vinculadas al Stack

- **Secretos fuera del repositorio:** `.env*` ignorado en `.gitignore`; variables privadas de TMDB viven **únicamente** en el BFF Proxy (Corte 3).
- **Allowlist HTTPS antes de abrir enlaces externos:** ningún string externo entra a `Linking.openURL` sin pasar por `DeepLinkResolver`.
- **SQL parametrizado:** todas las consultas en `expo-sqlite` usan *placeholders* `?` (nunca interpolación de strings).
- **Almacenamiento seguro futuro:** si una fase posterior agregara tokens de sesión, se empleará `expo-secure-store` (Keystore / Keychain), nunca `AsyncStorage` plano.
- **Dependencias mínimas:** instalar solo librerías necesarias y compatibles con Expo Go para reducir superficie de ataque y problemas de compatibilidad.
