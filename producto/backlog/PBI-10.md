# `PBI-10`: Identidad de Marca, Ícono Oficial, Splash Screen y Mini-Logo

- **Tipo:** Incremento de Producto (Branding / UI)
- **Esfuerzo estimado:** `2 pts`
- **Estado:** Implementado en rama `feat/pbi-10-marca-icono-splash` (pendiente de prueba en dispositivo y PR)
- **Requisitos y principios vinculados:** `INV-04`, `RNF-USA-01`, `RNF-PRIV-01`
- **Rama Git:** `feat/pbi-10-marca-icono-splash`

---

## 1. Historia de Usuario

> **Como** usuario de **Ya, ¿Qué Vemos?**,
> **quiero** reconocer la aplicación al instante en la pantalla de inicio de mi celular, al abrirla (splash screen) y en su encabezado principal,
> **para** percibir una identidad visual consistente, profesional y fiel a la Guía de Estilo v2.0.

---

## 2. Decisiones de Marca Aplicadas

- **Nombre oficial inmutable:** `Ya, ¿Qué Vemos?`.
- **Isotipo oficial:** lupa blanca hielo (evoca búsqueda y forma sutil de `Q`) con botón Play verde menta (`#7DD3A5`) contorneado en azul medianoche y arco superior celeste representando el tiempo disponible.
- **Paleta corporativa (`INV-04`):** Azul Océano `#026897` como fondo sólido del ícono, *adaptive icon* Android y *splash screen*.

---

## 3. Criterios de Aceptación

- [x] `assets/icon.png` (`1024×1024`, RGB opaco, fondo sólido `#026897`, sin esquinas blancas ni transparencias) listo para iOS.
- [x] `assets/android-icon-foreground.png` (`1024×1024` RGBA transparente, isotipo centrado dentro de la zona segura de Android Adaptive Icons).
- [x] `assets/android-icon-background.png` (`1024×1024`, RGB sólido `#026897`).
- [x] `assets/android-icon-monochrome.png` (`1024×1024` RGBA blanco puro `#FFFFFF` para iconos temáticos de Android).
- [x] `assets/splash-icon.png` (`1024×1024` RGBA transparente) configurado en `app.json` bajo `expo.splash` con `resizeMode: "contain"` y `backgroundColor: "#026897"`.
- [x] `assets/favicon.png` (`192×192`, RGB opaco) actualizado con el mismo isotipo oficial.
- [x] Archivo temporal original con marca de agua (`watermarked_img_*.png`) eliminado del repositorio tras derivar y verificar los 6 assets limpios.
- [x] Componente reutilizable `BrandMark` integrado en:
  - `AppHeader` (prop `showBrandMark`, activado en `Inicio` sobre `#026897`).
  - `app/auth.tsx` (encabezado compacto con versión `icon` redondeada sobre fondo claro).
- [x] `expo.version` actualizado a `0.5.0` y `expo.android.permissions` preservado en `[]`.
- [x] Pruebas automatizadas verificando existencia/tamaño de assets declarados en `app.json` y renderizado condicional de `BrandMark` en `AppHeader`.

---

## 4. Verificación Ejecutada

- Inspección visual de `icon.png`, `android-icon-foreground.png`, `android-icon-monochrome.png` (compuesto sobre fondo oscuro) y `splash-icon.png`.
- `npm run typecheck` (`tsc --noEmit`).
- `npm test -- --watchAll=false`.
- `npx expo export --platform android`.
