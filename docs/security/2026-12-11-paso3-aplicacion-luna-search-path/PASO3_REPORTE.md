# PASO 3 — Aplicación en producción del endurecimiento de `search_path` de `luna_*` (orden t1044u)

Base: `origin/main` = `77eea98d3c82ef51d180e3569ea25d2dd8c12e42` (checkout LF). Rama de evidencia: `sec/paso3-ejecucion-luna-search-path`. Este PR solo archiva evidencia: no contiene migraciones ni código, y no se fusiona sin orden literal del CLO.

## 1. Resultado

**Aceptado.** Se aplicó únicamente el orden 1 (`supabase/migrations/20261211120000_paso3_luna_search_path.sql`, SHA-256 `7218726617af1af2cb67b68eb0b79e044a1d9015e7c7b67b3f69652f2a10bb6e`). La comparación Fase A vs. Fase D muestra **un único cambio**, el permitido: `proconfig` de `public.luna_liquidar_costo(date, text, bigint)` y `public.luna_reservar_costo(date, text, bigint, bigint)` pasó de `{search_path=public}` a `{"search_path=pg_catalog, pg_temp"}`. Las otras 24 filas de la prueba son idénticas, salvo la marca de tiempo, que difiere por diseño. No se ejecutaron los órdenes 2, 3 ni 4, ni rollbacks, ni `supabase db push`; no se tocaron `hnsw.*`, Stripe ni los respaldos de OLA 18.

## 2. Fases y marcas de tiempo (UTC)

| Fase | Qué | Cuándo (UTC) | Resultado |
|---|---|---|---|
| A | Precheck de solo lectura (conector SQL) | 2026-12-12 03:47:29 | Conforme |
| A fresca | Mismo SQL, justo antes de la corrida real | 2026-12-12 04:14:25 | Idéntica a A salvo `ts_utc` |
| B | `--simular` | 2026-12-12, entre A y A fresca | Código 0; un solo archivo, huella y firma verificadas; no se conectó |
| C | Corrida real única, orden 1, ejecutada por el operador | entre la A fresca y la D | Salida sin `ABORTADO` (ver §4) |
| D | Postcheck de solo lectura, mismo SQL | 2026-12-13 02:45:34 | Solo cambian las dos filas permitidas |

## 3. Comparación Fase A fresca vs. Fase D

| Clave | Fase A fresca | Fase D | Estado |
|---|---|---|---|
| 00 transaction_read_only | `on` | `on` | idéntico |
| 01 ts_utc | `2026-12-12 04:14:25.340704+00` | `2026-12-13 02:45:34.981383+00` | difiere por diseño |
| 10 biblioteca_vectores | `92658` | `92658` | idéntico |
| 11 respaldo_c9 | `92513` | `92513` | idéntico |
| 12 respaldo_paso0 | `0` | `0` | idéntico |
| 13 v5_360 | `360` | `360` | idéntico |
| 20 feature_flags_filas | `9` | `9` | idéntico |
| 21 feature_flags_huella | `d3ac8ca216813840e9ef9ed7f440a806` | `d3ac8ca216813840e9ef9ed7f440a806` | idéntico |
| 30 luna_liquidar_costo proconfig | `{search_path=public}` | `{"search_path=pg_catalog, pg_temp"}` | **CAMBIO PERMITIDO** |
| 31 luna_liquidar_costo prosecdef | `true` | `true` | idéntico |
| 32 luna_liquidar_costo proacl | `{postgres=X/postgres,service_role=X/postgres}` | `{postgres=X/postgres,service_role=X/postgres}` | idéntico |
| 33 luna_liquidar_costo md5_prosrc | `259ac59b9598c2ba2fd1d4aa36064288` | `259ac59b9598c2ba2fd1d4aa36064288` | idéntico |
| 34 luna_liquidar_costo propietario | `postgres` | `postgres` | idéntico |
| 40 luna_reservar_costo proconfig | `{search_path=public}` | `{"search_path=pg_catalog, pg_temp"}` | **CAMBIO PERMITIDO** |
| 41 luna_reservar_costo prosecdef | `true` | `true` | idéntico |
| 42 luna_reservar_costo proacl | `{postgres=X/postgres,service_role=X/postgres}` | `{postgres=X/postgres,service_role=X/postgres}` | idéntico |
| 43 luna_reservar_costo md5_prosrc | `415f29ee765333cef7ae16cd7bbc4399` | `415f29ee765333cef7ae16cd7bbc4399` | idéntico |
| 44 luna_reservar_costo propietario | `postgres` | `postgres` | idéntico |
| 50 testigo 4a v2 proacl_es_NULL | `true` | `true` | idéntico |
| 51 v2 md5_prosrc | `ad99a36b16681b09dc5a4a9f054422d6` | `ad99a36b16681b09dc5a4a9f054422d6` | idéntico |
| 52 v2 proconfig | `NULL` | `NULL` | idéntico |
| 60 v3 md5_prosrc | `014170b079719e734134dee986f7b28b` | `014170b079719e734134dee986f7b28b` | idéntico |
| 61 v3 proacl | `{postgres=X/postgres,service_role=X/postgres}` | `{postgres=X/postgres,service_role=X/postgres}` | idéntico |
| 62 v3 proconfig | `{"search_path=public, pg_temp",hnsw.iterative_scan=relaxed_order,hnsw.max_scan_tuples=10000}` | `{"search_path=public, pg_temp",hnsw.iterative_scan=relaxed_order,hnsw.max_scan_tuples=10000}` | idéntico |
| 70 testigo 4b v_biblio_posible_anon_erronea reloptions | `NULL` | `NULL` | idéntico |
| 71 v_biblio_posible_anon_erronea relacl | `{postgres=arwdDxtm/postgres,anon=Dxtm/postgres,authenticated=Dxtm/postgres,service_role=Dxtm/postgres}` | `{postgres=arwdDxtm/postgres,anon=Dxtm/postgres,authenticated=Dxtm/postgres,service_role=Dxtm/postgres}` | idéntico |
| 80 testigo 4c auditor_devops_ro rolcanlogin | `true` | `true` | idéntico |

Invariantes confirmados idénticos: conteos 92,658 / 92,513 / 0 / 9 y 360 V5; huella de `feature_flags` `d3ac8ca2…`; `prosecdef` = true, `proacl` = `{postgres=X/postgres,service_role=X/postgres}` y propietario `postgres` en ambas `luna_*`; `md5(prosrc)` `259ac59b…` y `415f29ee…`; testigos 4a (`buscar_biblioteca_v2` con `proacl` NULL), 4b (`v_biblio_posible_anon_erronea` sin opciones) y 4c (`auditor_devops_ro` con LOGIN); v2 `ad99a36b…` y v3 `014170b0…` con sus `proacl` y `proconfig`. La comparación se hizo por programa sobre las tres capturas (A, A fresca y D, 27 filas cada una); A y A fresca solo difieren en `ts_utc`.

## 4. Salvedades

- **Código de salida de la Fase C:** el operador entregó la salida del ejecutor pero no el código de salida. El ejecutor no imprime nada más si todo pasa y, si falla, imprime una línea `ABORTADO`; no hay ninguna. Además, la Fase D confirma exactamente las condiciones que verifica la aserción final de la migración (proconfig, `md5(prosrc)`, `prosecdef` y `proacl`). No se afirma haber visto el código `0`.
- **Separación temporal:** entre la A fresca y la D pasaron unas 22 h, por lo que la D no es una foto inmediata. Ninguna otra fila difiere, por lo que no se observa deriva en lo medido.
- **Fase B:** el ejecutor exige la variable de conexión en el entorno aunque no se conecte; se usó un valor ficticio sin credenciales, que no se imprime. La Fase C la corrió el operador con la conexión real, que el asistente no leyó ni guardó (no existe en esta estación).
- **Autoría del SQL de solo lectura:** `PASO3_PRE_POSTCHECK.sql` lo redactó el asistente a partir de los testigos descritos en la orden; es el mismo en las Fases A, A fresca y D.

## 5. Higiene y omisiones

Omisiones: **0** (las salidas de A, A fresca, B, C y D están completas en `PASO3_EJECUCION_CRUDA.txt`, sin editar). Escaneo de los tres archivos: 0 coincidencias de cadenas de conexión, credenciales, JWT, datos de usuarios de autenticación, correos, IP y rutas absolutas locales.

## 6. Huellas SHA-256 (blobs LF)

| Archivo | Bytes | SHA-256 |
|---|---|---|
| `docs/security/2026-12-11-paso3-aplicacion-luna-search-path/PASO3_PRE_POSTCHECK.sql` | 5154 | `3cd7048f7a8643a9b51c4ee1d66c09814cdbaee5d1d3a36e84d6427a8030612f` |
| `docs/security/2026-12-11-paso3-aplicacion-luna-search-path/PASO3_EJECUCION_CRUDA.txt` | 10010 | `46ec03f871eccb2121b7f3b3aa188d7883876c1ed721ffd8c32b1981652b587c` |

La huella de este reporte no puede constar en sí mismo; se informa en el mensaje del PR.
