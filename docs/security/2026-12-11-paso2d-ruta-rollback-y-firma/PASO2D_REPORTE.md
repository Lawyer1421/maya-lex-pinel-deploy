# PASO 2D — Ruta auditada de rollback en el ejecutor, Rollback 3 reforzado y firma de PASO2C (orden t1041u)

Base: `origin/main` = `68f8b0d781b960ae49f485f9d4926411e58dc49b`. Rama: `sec/paso2d-ruta-rollback-y-firma`. Este PR no se fusiona sin orden literal del CLO y no aplica nada en producción ni en staging.

## 1. Desviación que requiere decisión del CLO (Rollback 3 y `proacl`)

La orden pide que el Rollback 3 verifique `proacl::text = '{=X/postgres,postgres=X/postgres,service_role=X/postgres}'` (con entrada PUBLIC) en `luna_liquidar_costo` y `luna_reservar_costo`. **El estado verificado en producción es otro:** `{postgres=X/postgres,service_role=X/postgres}`, sin PUBLIC (evidencia: `docs/security/2026-12-11-paso2b-ensayo-desechable/`, y la propia migración 3 exige ese conjunto). Ninguna de las cuatro migraciones toca el ACL de las `luna_*`. Con el valor literal pedido, el Rollback 3 abortaría siempre en producción (fail-closed, pero inservible).

Se implementó, por tanto, la verificación del ACL **real**, comparado como conjunto ordenado: `postgres=X/postgres,service_role=X/postgres`. Se comprobó que una entrada PUBLIC también aborta (caso E-N2). Si el CLO confirma que el valor con PUBLIC era intencional, es un cambio de una línea, pero implicaría modificar antes el ACL de producción, lo cual está fuera de este PR.

## 2. Candados de `scripts/olas/ejecutar-sql.ts`

**Modo normal (sin `--rollback`):** rechaza con error cualquier archivo de `supabase/rollbacks/` que figure en un paso ejecutable (orden distinto de 99); los pasos de orden 99 nunca se ejecutan; rechaza `--archivo`, `--reporte` y `--confirmacion-clo`.

**Modo `--rollback`**, todos previos a escribir nada salvo el 3 y el 5, que operan ya conectado:

1. **Rutas y huellas:** solo `supabase/rollbacks/*.sql` (se rechazan `supabase/migrations/`, rutas con `..` y cualquier otra); la ruta y la huella SHA-256 (bytes LF) deben constar en el manifiesto.
2. **Un archivo por corrida:** exactamente un `--archivo`.
3. **Orden inverso `4c → 4b → 4a → 3`:** el manifiesto declara `paso`/`ordenRollback` y el ejecutor exige esa secuencia exacta; ya conectado y **antes de abrir la transacción**, una sonda en `BEGIN READ ONLY … ROLLBACK` impide revertir 4b mientras 4c siga aplicado (`pg_roles.rolcanlogin`), 4a mientras 4b siga aplicado (`security_invoker` de la vista) y 3 mientras 4a siga aplicado (ausencia de entrada PUBLIC en el ACL de `buscar_biblioteca_v2`). Si no puede comprobarlo, aborta.
4. **Confirmación del CLO:** `--reporte` debe ser el pliego del manifiesto y su **línea 3** debe ser exactamente `**Estado:** PASO2C FIRMADA`; el pliego debe citar la huella del rollback; `--confirmacion-clo` debe ser la frase literal `requiereFirmaRollback` del archivo en el manifiesto (`AUTORIZO ROLLBACK PASO2C 4c`, `… 4b`, `… 4a`, `… 3`).
5. **Controles conservados:** la variable de conexión solo del entorno, ref y host del destino, y la huella de 360 filas V5 de producción (ahora en una función compartida por ambos modos), más el contrato `BEGIN; … COMMIT;` del archivo SQL, que se exige en modo `--rollback`. No se exige en modo normal porque un ensayo existente (`docs/corpus/fase2/2026-11-27-correccion-c2-lp-art28/01_ensayo_staging.sql`) termina en `ROLLBACK;` a propósito.

Cambios de esquema del manifiesto (solo en los rollbacks): `paso`, `ordenRollback`, `requiereFirmaRollback`. Además se actualizó el texto de `descripcion`, que decía que el ejecutor no ejecuta los rollbacks.

## 3. Pruebas en CI

`tests/ejecutar-sql-rollback.test.ts` (23 pruebas; el workflow `CI` ya ejecuta `npm run test`, sin red ni credenciales; repositorio sintético temporal y cliente SQL falso). Cubre: rechazo en modo normal de un rollback; rechazo de migraciones, de no listados, de huella distinta, de más de un archivo (y de ninguno), de secuencia mal declarada, de SQL sin `BEGIN;`/`COMMIT;`, de pliego `PENDIENTE`/sin firma en línea 3/ajeno/sin citar la huella, de falta o error de `--confirmacion-clo`, del gate de 360 V5, del orden inverso por estado de BD (3 casos) y de estado no comprobable; y el caso permitido `4c → 4b → 4a → 3` un archivo por corrida. Más una prueba del manifiesto real: huellas (bytes LF), las 7 huellas inmutables y la línea 3 firmada con las 8 huellas citadas.

Resultados locales: `typecheck` verde; pruebas del ejecutor 43/43 (23 nuevas + 20 existentes de `olas-paquete`). Suite global en checkout LF: la rama y `origin/main` tienen **los mismos 10 fallos preexistentes** (entorno local, sin poppler/tiempos), la rama suma +23 pruebas y 0 fallos nuevos. En el árbol de trabajo con CRLF de Windows hay 19 fallos (mismo conjunto más artefactos de CRLF). `npm run build`: compila y pasa TypeScript, pero el prerender falla duro por no haber credenciales de Supabase, que no se usan por gobernanza; el CI del repositorio no ejecuta `build`.

## 4. Ensayo en clúster desechable (pgvector 0.8.0 real)

PostgreSQL 17.12 portátil, puerto 55434, SSL local autofirmado (el ejecutor no se modificó para el entorno local), `pgvector` 0.8.0 (DLL SHA-256 `c200fe95…0e96`, zip `4ade2b13…751f`, ambos verificados), base `maya_lex_paso2d_desechable`, 360 filas V5 para el gate real, rol de conexión con el nombre `postgres.<ref>` que opera como `postgres` (emula el usuario del pooler). Todo se ejecutó desde un checkout LF para que las huellas coincidan. Resultado:

- **Rechazos (10):** R1–R10 abortaron todos (modo normal con rollback; `--rollback` con migración; huella alterada; 2 archivos; pliego `PENDIENTE`; sin y con frase equivocada; sin `BEGIN`/`COMMIT`; sin `--reporte`; modo normal con `--archivo`); la base quedó idéntica.
- **Aplicación por el ejecutor** de 3, 4a, 4b, 4c: las 4 salidas con código 0.
- **Orden inverso violado:** intentos de revertir 4b, 4a y 3 con todo aplicado abortaron por estado de BD; base idéntica. **Gate:** con 359 V5 el rollback abortó; base idéntica.
- **Rollbacks por el ejecutor, uno por corrida, 4c → 4b → 4a → 3:** los 4 con código 0. 4c y 4b restituyen exactamente el estado previo; 4a lo restituye salvo `proacl` NULL → explícito de `buscar_biblioteca_v2` (decisión ya aprobada por el CLO); 3 vuelve a BASE con esa única diferencia.
- **Rollback 3 negativo:** aborta y deja la base idéntica ante `proacl` con EXECUTE extra a `anon`, ante `proacl` con PUBLIC y ante `luna_liquidar_costo` no SECURITY DEFINER.
- **Reaplicación** de las 4 migraciones por el ejecutor: estado idéntico al de la primera aplicación. `buscar_biblioteca_v3` con vector real devuelve 2 filas.
- Clúster destruido (`DROP DATABASE`, servidor detenido, directorios borrados).

Conexiones a producción: **0**. Conexiones a staging: **0**. Omisiones: **0** en el ensayo; se omiten (y se anotan) solo el log del `build` y el log completo de la suite global, por contener rutas locales o ser extenso. Dos ediciones anotadas en la cruda: ruta local sustituida por `<RAIZ>` y el separador del encabezado de npm.

## 5. Alcance, pendientes y huellas

- **Pliego de PASO2C:** solo se cambiaron la línea 3 (`**Estado:** PASO2C FIRMADA`) y la huella y tamaño del Rollback 3 en su tabla, más el tamaño y la huella del manifiesto que ya citaba (cambió). Su sección 11 (procedimiento de firma) y su sección 5 quedan desactualizadas, por estar fuera del alcance cerrado; se pueden corregir en un PR posterior.
- **Huellas inmutables (verificadas):** las 4 migraciones y los rollbacks 4a, 4b y 4c conservan exactamente las huellas de la orden (prueba automática y comprobación contra los blobs).
- Higiene: 0 coincidencias de cadenas de conexión, credenciales, JWT, datos de usuarios de autenticación, correos, IP y rutas absolutas locales en los archivos nuevos o modificados del PR; el nombre de la variable de conexión del entorno ya figuraba en el propio ejecutor (sin valor alguno).

| Archivo (blob LF) | Bytes | SHA-256 |
|---|---|---|
| `scripts/olas/ejecutar-sql.ts` | 18343 | `5823ad724cce25ffafdbf4328d5390b848b0f78cc7dc06921e33418d8cf3cdab` |
| `tests/ejecutar-sql-rollback.test.ts` | 13381 | `6f289f8a59642ff6535f2751f96254a36787b2dfd1c4f08c0dfe9f26af172ab8` |
| `supabase/rollbacks/20261211120000_paso3_luna_search_path_rollback.sql` | 2316 | `3b3ce8ca510ab6469bb1004b6b7cac5c4ed060fe9b55358476533a33151d452f` |
| `supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json` | 3303 | `dd5e23c0a64296b27399a7660d6e72751b9af1e0b6f04f38f490d246af1f554c` |
| `docs/security/2026-12-11-paso2c-ajuste-pre-aplicacion/PASO2C_REPORTE_Y_MANIFIESTO.md` | 8788 | `c2a7d3d5c7fb9df0336ceb8ad8a059bcc7f40fee50df63b970d988a75bf9e28b` |
| `docs/security/2026-12-11-paso2d-ruta-rollback-y-firma/PASO2D_VALIDACION_ROLLBACK_Y_FIRMA.sql` | 38643 | `8c66ed4c9b06e709c067b4966ef32dbafee044844e37566523e2f46633fa8b9d` |
| `docs/security/2026-12-11-paso2d-ruta-rollback-y-firma/PASO2D_VALIDACION_ROLLBACK_Y_FIRMA_CRUDA.txt` | 200296 | `6865e3dece3614d07956d34e533507d31252b1fe9f5d4314539c99b972f33027` |

Huellas inmutables (sin cambio): migración 3 `7218726617af1af2cb67b68eb0b79e044a1d9015e7c7b67b3f69652f2a10bb6e`; 4a `4b34d4cb025e782218c2adab51a87b03fd6a8a5804452278f21c57aa3291bb71`; 4b `ca8373c77730affc3a197ebe62363456647888cc01ae6b22f2f01945acf7101f`; 4c `9999b6c6dfa6c1977782eceab2d9092ac638f79af9889b6a3ca4a584fc61c030`; rollback 4a `9c10ce2b662f0b5f8038ea0faf75621141b82281f36122fb97da79d5cf70bfbe`; rollback 4b `bb2912aaea8eaa9579e1b1b990b5336d6e237ad645767f6f659d4631ae1ac750`; rollback 4c `b719898e3985964b421a6357040d1bb9164bb4ce3f2eaa9ec93a0ced6b1f3799`.

La huella de este reporte no puede constar en sí mismo; se informa en el mensaje del PR.
