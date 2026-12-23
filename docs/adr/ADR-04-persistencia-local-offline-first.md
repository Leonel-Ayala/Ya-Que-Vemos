# ADR-04: Persistencia Local Offline-First con `expo-sqlite`

- **Estado:** Propuesto (pendiente de aprobación — 2026-12-22)
- **Contexto:** La persona objetivo (*Camila Silva*) usa la app en trayectos diarios de bus en Chile donde la señal móvil puede ser intermitente o nula. Además, el MVP no requiere cuentas de usuario ni sincronización multi-dispositivo (`vision-alcance.md`).
- **Alternativas evaluadas:**
  - *`AsyncStorage` (clave-valor JSON):* adecuado solo para preferencias mínimas; frágil e ineficiente para búsquedas por texto insensible a tildes, relaciones series–plataformas–episodios y filtros por duración.
  - *Backend en la nube obligatorio (Firebase / Supabase) desde el inicio:* añade latencia, costos, autenticación y fallo en modo avión sin aportar valor al MVP.
  - *`expo-sqlite`:* base relacional embebida, incluida de serie en Expo Go, rápida (`p95 ≤ 150 ms`), soporta consultas parametrizadas (`?`) y modela fielmente el esquema relacional.
- **Decisión:** Adoptar **`expo-sqlite`** como motor único de persistencia local *offline-first* para el catálogo local/cacheado, `Recomendadas` sociales, lista `Para Ver` y `user_preferences` (ej. tiempo de trayecto por defecto y región `CL`).
- **Consecuencias:**
  - *Positivas:* operación completa en modo avión (`RNF-OFF-01`); búsquedas instantáneas; integridad referencial relacional; consultas parametrizadas seguras contra SQL injection (`RNF-SEC-02`); cero cuentas ni recolección de PII (`RNF-PRIV-01`).
  - *Negativas:* si el usuario cambia de teléfono o desinstala la app, los datos locales (`Para Ver` y recomendaciones propias) no se sincronizan en la nube (aceptable en el alcance actual).
- **Evidencia / Verificación prevista:** pruebas de migración/seed inicial, consultas parametrizadas y prueba manual en modo avión (`PBI-01`, `PBI-04`, `PBI-05`).
