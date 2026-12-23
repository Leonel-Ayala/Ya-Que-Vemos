## Qué cambia
<!-- Describir en una o dos frases qué modificaciones introduce este Pull Request -->

## Por qué
<!-- Indicar el Corte Vertical, PBI, ADR, defecto u observación que atiende. Ejemplo: Implementa PBI-01..PBI-06 / ADR-01..ADR-05. -->

## Evidencia
- Pruebas unitarias y de componente: `npm test -- --watchAll=false` → N passed
- Chequeo de tipos: `npm run typecheck` → 0 errores
- Verificación de BFF Proxy: `node --check bff-proxy/server.mjs && node --check bff-proxy/cloudflare-worker.mjs`
- Empaquetado móvil: `npx expo export --platform android`

## Revisión solicitada a
<!-- Nombre del revisor asignado (ej. Sebastián Silva / Leonel Ayala) -->
