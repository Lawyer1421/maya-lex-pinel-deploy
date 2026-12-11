# PRECHEQUEO DE SOLO LECTURA: VISTA `v_biblio_posible_anon_erronea` Y FUNCIONES `public` (2026-12-11)

Alcance: **solo evidencia**. Cero migraciones, cero cambios de código, cero escrituras en producción (`thgrhueckkjdutjvcufp`) o staging (`aicakncgtuiiuomflkqj`). Todas las consultas se ejecutaron en `BEGIN READ ONLY;` con `transaction_read_only = on` y `now()` en cada `SELECT`. SQL exacto: `PRECHEQUEO_VISTA_Y_FUNCIONES_RO.sql`; salida literal sin editar: `PRECHEQUEO_VISTA_Y_FUNCIONES_RO_CRUDA.txt`. Base: `origin/main` = `6bd659233b5a88ea6238f4b1db70b3c1e5fd3125`.

## 1. Vista `public.v_biblio_posible_anon_erronea`

| Dato | Producción | Staging |
|---|---|---|
| `ts_utc` | 2026-12-11 15:38:52.61328+00 | 2026-12-11 15:38:53.142501+00 |
| `transaction_read_only` | on | on |
| Existe | **sí** (`relkind = v`) | **no** (`to_regclass` = NULL) |
| Propietario | `postgres` | n/a |
| `reloptions` | **NULL** | n/a |
| `security_invoker` | **NO activo** | n/a |
| `security_barrier` | **NO activo** | n/a |
| `relacl` | `{postgres=arwdDxtm/postgres,anon=Dxtm/postgres,authenticated=Dxtm/postgres,service_role=Dxtm/postgres}` | n/a |
| `has_table_privilege(anon, SELECT)` | false | n/a |
| `has_table_privilege(authenticated, SELECT)` | false | n/a |

Definición en producción (`pg_get_viewdef`):

```sql
SELECT id, coleccion, materia,
  metadata ->> 'tipo_fuente' AS tipo_fuente_original,
  metadata ->> 'archivo_src' AS archivo_src,
  "left"(contenido, 200) AS muestra
FROM biblioteca_vectores
WHERE (metadata ->> 'tipo_fuente') = ANY (ARRAY['ley','normativo_codigo','codigo_base'])
  AND contenido ~ '\[(Cliente|Empresa)_An[oó]nimo|Tel[eé]fono_Oculto|Expediente_Anonimizado\]';
```

Análisis:

- **Sin `security_invoker` ni `security_barrier`** en producción: la vista se evalúa con los privilegios de su propietario (`postgres`) y por tanto **no aplica la RLS de `biblioteca_vectores` al invocador**.
- **Mitigante verificado:** `anon` y `authenticated` tienen `SELECT = false` sobre la vista. Su `relacl` les concede solo `D`/`x`/`t`/`m` (TRUNCATE, REFERENCES, TRIGGER, MAINTAIN), que no permiten leer filas. Hoy no hay exposición de lectura por la API; sí persiste el hallazgo del linter (vista tipo SECURITY DEFINER) y los privilegios de escritura/administración excedentes sobre una vista.
- En staging la vista **no existe**: no hay nada que corregir allí, pero producción y staging difieren en este objeto.
- El contenido de la vista (200 caracteres de texto normativo con marcas de anonimización) es de diagnóstico interno; una búsqueda en el repositorio (excluyendo `docs/`, `.git/`, `node_modules/`) no encuentra ninguna referencia a `v_biblio_posible_anon_erronea`: ninguna ruta de la app la consulta.
- Este documento **no** modifica la vista. Una corrección posible, a ordenar por separado por el CLO, sería `ALTER VIEW … SET (security_invoker = true)` y `REVOKE` de los privilegios excedentes.

## 2. Inventario de las 124 funciones `public` en producción

Consulta: `pg_proc` ⨝ `pg_namespace` (`public`, `prokind IN ('f','p')`) con `LEFT JOIN pg_depend (deptype='e')` y `pg_extension`. Marca de tiempo del inventario: 2026-12-11 15:39:05.294064+00.

Resumen: **124 funciones = 114 de la extensión `vector` + 10 propias.**

- **114 de `vector`:** todas con `EXECUTE` para PUBLIC, `anon`, `authenticated` y `service_role` (ACL por defecto de `supabase_admin`: `{=X/supabase_admin,supabase_admin=X/supabase_admin,postgres=X/supabase_admin,anon=X/supabase_admin,authenticated=X/supabase_admin,service_role=X/supabase_admin}`); todas `SECURITY INVOKER`. Pertenecen a la extensión: revocarlas función por función no es la vía adecuada (se reinstalarían con la extensión); el tratamiento correcto es decisión aparte (p. ej. mover la extensión a otro esquema). **No se proponen como candidatas.**
- **10 propias:** tabla de §2.1. Triggers: la consulta de la Parte 5 (2026-12-11 15:42:26.974096+00) muestra **0 triggers no internos en `public`** en producción; por tanto ninguna de las 10 funciones propias es función de trigger y ninguna se excluye por ese motivo.

### 2.1 Funciones propias (10) y cruce con `.rpc(` del repositorio

Búsqueda: `grep -rn "\.rpc("` sobre `*.ts, *.tsx, *.js, *.mjs, *.cjs, *.py`, excluyendo `docs/`, `.git/`, `node_modules/`, `.next/`, `tmp/`, `out/`. Resultado: 9 llamadas reales (más un comentario en `scripts/ingesta-civil.ts:11` y la firma del tipo en `lib/legal-os/skills/corpus-retriever.ts:33`). El nombre de la RPC llega por constante/variable en `semantic-retriever.ts:202` y `cost-counter.ts:29-30`. Todo cliente de servidor usa `createServerSupabaseClient()` (`lib/supabase.ts`, clave **service_role**); los clientes de navegador (`lib/supabase-browser.ts`, `src/lib/supabase/browser.ts`) **no contienen ninguna llamada `.rpc(`**, y no hay llamadas REST `/rpc/`.

Columnas de privilegio: EXECUTE para PUBLIC/anon/authenticated/service_role.

| Función | Firma | Retorno | SECURITY DEFINER | `proacl` | PUBLIC/anon/auth/svc | Llamadas `.rpc(` (archivo:línea) | Clasificación |
|---|---|---|---|---|---|---|---|
| `buscar_biblioteca` | `query_embedding vector, coleccion_filtro text, materia_filtro text, limite integer` | `record` | no | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` | sí/sí/sí/sí | **Ninguna** (solo comentario en `lib/legal-retrieval/semantic-retriever.ts:159`; sin llamada) | **Candidata a REVOCAR** (sin llamadores; legado) |
| `buscar_biblioteca_v2` | `query_embedding vector, coleccion_filtro text, materia_filtro text, limite integer, solo_norma_vigente boolean` | `record` | no | `NULL (defecto)` | sí/sí/sí/sí | `lib/legal-retrieval/semantic-retriever.ts:205` y `:212` (nombre en `:202`, rama sin país) | RPC activa de la app (service_role). **Candidata a REVOCAR de PUBLIC/anon/authenticated** (previo GRANT explícito a `service_role`, pues `proacl` es NULL) |
| `buscar_biblioteca_v3` | `query_embedding vector, coleccion_filtro text, materia_filtro text, limite integer, solo_norma_vigente boolean, jurisdiccion_filtro text` | `record` | no | `{postgres=X/postgres,service_role=X/postgres}` | no/no/no/sí | `lib/legal-retrieval/semantic-retriever.ts:205` y `:212` (nombre en `:202`, rama con país) | RPC activa; **ya restringida** (solo service_role) |
| `buscar_conocimiento_comunidad` | `query_embedding vector, materia_filtro text, tipo_filtro text, limite integer` | `record` | no | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` | sí/sí/sí/sí | `lib/self-learning/buscar.ts:28` | RPC activa (service_role). **Candidata a REVOCAR de PUBLIC/anon/authenticated** |
| `buscar_plantilla` | `query_embedding vector, tipo_filtro text, limite integer` | `record` | no | `{=X/postgres,postgres=X/postgres,service_role=X/postgres}` | sí/sí/sí/sí | `lib/self-learning/buscar-plantilla.ts:31` | RPC activa (service_role). **Candidata a REVOCAR de PUBLIC/anon/authenticated** |
| `luna_liquidar_costo` | `p_dia date, p_plan text, p_delta_micro_usd bigint` | `void` | sí | `{postgres=X/postgres,service_role=X/postgres}` | no/no/no/sí | `lib/luna/cost-counter.ts:48` (constante `:30`; cliente en `lib/luna/engine.ts:109`) | RPC activa; **ya restringida** |
| `luna_reservar_costo` | `p_dia date, p_plan text, p_micro_usd bigint, p_tope_micro_usd bigint` | `boolean` | sí | `{postgres=X/postgres,service_role=X/postgres}` | no/no/no/sí | `lib/luna/cost-counter.ts:38` (constante `:29`; cliente en `lib/luna/engine.ts:109`) | RPC activa; **ya restringida** |
| `paypal_apply_downgrade` | `p_paypal_sub_id text, p_new_status text, p_event_type text` | `jsonb` | no | `{postgres=X/postgres,service_role=X/postgres}` | no/no/no/sí | `lib/paypal/state-machine.ts:296` | RPC activa; **ya restringida** |
| `paypal_apply_event` | `p_user_identifier text, p_paypal_sub_id text, p_paypal_payer_id text, p_email text, p_tier text, p_new_status text, p_grants_access boolean, p_event_type text` | `jsonb` | no | `{postgres=X/postgres,service_role=X/postgres}` | no/no/no/sí | `lib/paypal/state-machine.ts:239` | RPC activa; **ya restringida** |
| `resolver_articulo_exacto` | `p_instrumento_id text, p_num_articulo_norm text, p_limite integer` | `record` | no | `{postgres=X/postgres,service_role=X/postgres}` | no/no/no/sí | Constante `lib/legal-os/skills/corpus-retriever.ts:17`, llamada inyectada en `:43` (`crearRecuperadorRpc`, `:39`); sin cableado en código no-test | Usada por scripts/pruebas; **ya restringida** |

Conclusiones sobre las 10 propias:

1. **Ya restringidas a `service_role` (6):** `buscar_biblioteca_v3`, `luna_liquidar_costo`, `luna_reservar_costo`, `paypal_apply_downgrade`, `paypal_apply_event`, `resolver_articulo_exacto`. Sin acción.
2. **Aún ejecutables por PUBLIC, `anon` y `authenticated` (4):** `buscar_biblioteca`, `buscar_biblioteca_v2`, `buscar_conocimiento_comunidad`, `buscar_plantilla`. Las cuatro son `SECURITY INVOKER` (la RLS de las tablas subyacentes aplica al invocador) y devuelven filas con `RETURNS record`.
   - **Candidata sin llamadores:** `buscar_biblioteca` (legado; ninguna llamada `.rpc(`).
   - **Activas, llamadas solo con `service_role` desde el servidor:** `buscar_biblioteca_v2` (`semantic-retriever.ts:205/212`), `buscar_conocimiento_comunidad` (`buscar.ts:28`), `buscar_plantilla` (`buscar-plantilla.ts:31`). Revocarles EXECUTE a PUBLIC/anon/authenticated **no rompe a la app** mientras `service_role` conserve el privilegio. Atención: `buscar_biblioteca_v2` tiene `proacl` NULL, de modo que `service_role` hoy ejecuta **por PUBLIC**; antes o junto con el `REVOKE … FROM PUBLIC` hay que hacer `GRANT EXECUTE … TO service_role` (como ya está en `buscar_biblioteca_v3`). La migración de `buscar_biblioteca_v2` y la huella md5 del `prosrc` (`ad99a36b16681b09dc5a4a9f054422d6`) no cambian con un `REVOKE`.
3. **Ninguna función propia es función de trigger** (0 triggers en `public`).

### 2.2 Hallazgos colaterales (no son parte del REVOKE)

- **`stripe_apply_event` no existe en producción** (Parte 5: `to_regprocedure` = false; 0 por nombre), pero `lib/stripe/apply.ts:22` la invoca con `.rpc('stripe_apply_event', …)` y su migración está en `supabase/migrations/20261112000000_stripe_billing_foundation.sql:316`. Hoy el camino de escritura de Stripe fallaría en producción hasta que esa migración se aplique. Se informa; no se ordena nada.
- **`public.handle_updated_at()`** (usada por los triggers declarados en `supabase/schema.sql:106-116`) **no existe en producción** y no hay triggers en `public`; el esquema de producción no coincide con `schema.sql` en este punto.
- El código apunta a funciones que el inventario de producción no contiene solo en el caso de `stripe_apply_event`; las demás (`buscar_*`, `luna_*`, `paypal_*`, `resolver_articulo_exacto`) existen.

### 2.3 Las 114 funciones de la extensión `vector`

Todas: `SECURITY INVOKER`, `proowner = supabase_admin`, EXECUTE PUBLIC/anon/authenticated/service_role = sí/sí/sí/sí.

| # | Función | Firma | Retorno | PUBLIC/anon/auth/svc |
|---|---|---|---|---|
| 1 | `array_to_halfvec` | `double precision[], integer, boolean` | halfvec | sí/sí/sí/sí |
| 2 | `array_to_halfvec` | `integer[], integer, boolean` | halfvec | sí/sí/sí/sí |
| 3 | `array_to_halfvec` | `numeric[], integer, boolean` | halfvec | sí/sí/sí/sí |
| 4 | `array_to_halfvec` | `real[], integer, boolean` | halfvec | sí/sí/sí/sí |
| 5 | `array_to_sparsevec` | `double precision[], integer, boolean` | sparsevec | sí/sí/sí/sí |
| 6 | `array_to_sparsevec` | `integer[], integer, boolean` | sparsevec | sí/sí/sí/sí |
| 7 | `array_to_sparsevec` | `numeric[], integer, boolean` | sparsevec | sí/sí/sí/sí |
| 8 | `array_to_sparsevec` | `real[], integer, boolean` | sparsevec | sí/sí/sí/sí |
| 9 | `array_to_vector` | `double precision[], integer, boolean` | vector | sí/sí/sí/sí |
| 10 | `array_to_vector` | `integer[], integer, boolean` | vector | sí/sí/sí/sí |
| 11 | `array_to_vector` | `numeric[], integer, boolean` | vector | sí/sí/sí/sí |
| 12 | `array_to_vector` | `real[], integer, boolean` | vector | sí/sí/sí/sí |
| 13 | `binary_quantize` | `halfvec` | bit | sí/sí/sí/sí |
| 14 | `binary_quantize` | `vector` | bit | sí/sí/sí/sí |
| 15 | `cosine_distance` | `halfvec, halfvec` | double precision | sí/sí/sí/sí |
| 16 | `cosine_distance` | `sparsevec, sparsevec` | double precision | sí/sí/sí/sí |
| 17 | `cosine_distance` | `vector, vector` | double precision | sí/sí/sí/sí |
| 18 | `halfvec` | `halfvec, integer, boolean` | halfvec | sí/sí/sí/sí |
| 19 | `halfvec_accum` | `double precision[], halfvec` | double precision[] | sí/sí/sí/sí |
| 20 | `halfvec_add` | `halfvec, halfvec` | halfvec | sí/sí/sí/sí |
| 21 | `halfvec_avg` | `double precision[]` | halfvec | sí/sí/sí/sí |
| 22 | `halfvec_cmp` | `halfvec, halfvec` | integer | sí/sí/sí/sí |
| 23 | `halfvec_combine` | `double precision[], double precision[]` | double precision[] | sí/sí/sí/sí |
| 24 | `halfvec_concat` | `halfvec, halfvec` | halfvec | sí/sí/sí/sí |
| 25 | `halfvec_eq` | `halfvec, halfvec` | boolean | sí/sí/sí/sí |
| 26 | `halfvec_ge` | `halfvec, halfvec` | boolean | sí/sí/sí/sí |
| 27 | `halfvec_gt` | `halfvec, halfvec` | boolean | sí/sí/sí/sí |
| 28 | `halfvec_in` | `cstring, oid, integer` | halfvec | sí/sí/sí/sí |
| 29 | `halfvec_l2_squared_distance` | `halfvec, halfvec` | double precision | sí/sí/sí/sí |
| 30 | `halfvec_le` | `halfvec, halfvec` | boolean | sí/sí/sí/sí |
| 31 | `halfvec_lt` | `halfvec, halfvec` | boolean | sí/sí/sí/sí |
| 32 | `halfvec_mul` | `halfvec, halfvec` | halfvec | sí/sí/sí/sí |
| 33 | `halfvec_ne` | `halfvec, halfvec` | boolean | sí/sí/sí/sí |
| 34 | `halfvec_negative_inner_product` | `halfvec, halfvec` | double precision | sí/sí/sí/sí |
| 35 | `halfvec_out` | `halfvec` | cstring | sí/sí/sí/sí |
| 36 | `halfvec_recv` | `internal, oid, integer` | halfvec | sí/sí/sí/sí |
| 37 | `halfvec_send` | `halfvec` | bytea | sí/sí/sí/sí |
| 38 | `halfvec_spherical_distance` | `halfvec, halfvec` | double precision | sí/sí/sí/sí |
| 39 | `halfvec_sub` | `halfvec, halfvec` | halfvec | sí/sí/sí/sí |
| 40 | `halfvec_to_float4` | `halfvec, integer, boolean` | real[] | sí/sí/sí/sí |
| 41 | `halfvec_to_sparsevec` | `halfvec, integer, boolean` | sparsevec | sí/sí/sí/sí |
| 42 | `halfvec_to_vector` | `halfvec, integer, boolean` | vector | sí/sí/sí/sí |
| 43 | `halfvec_typmod_in` | `cstring[]` | integer | sí/sí/sí/sí |
| 44 | `hamming_distance` | `bit, bit` | double precision | sí/sí/sí/sí |
| 45 | `hnsw_bit_support` | `internal` | internal | sí/sí/sí/sí |
| 46 | `hnsw_halfvec_support` | `internal` | internal | sí/sí/sí/sí |
| 47 | `hnsw_sparsevec_support` | `internal` | internal | sí/sí/sí/sí |
| 48 | `hnswhandler` | `internal` | index_am_handler | sí/sí/sí/sí |
| 49 | `inner_product` | `halfvec, halfvec` | double precision | sí/sí/sí/sí |
| 50 | `inner_product` | `sparsevec, sparsevec` | double precision | sí/sí/sí/sí |
| 51 | `inner_product` | `vector, vector` | double precision | sí/sí/sí/sí |
| 52 | `ivfflat_bit_support` | `internal` | internal | sí/sí/sí/sí |
| 53 | `ivfflat_halfvec_support` | `internal` | internal | sí/sí/sí/sí |
| 54 | `ivfflathandler` | `internal` | index_am_handler | sí/sí/sí/sí |
| 55 | `jaccard_distance` | `bit, bit` | double precision | sí/sí/sí/sí |
| 56 | `l1_distance` | `halfvec, halfvec` | double precision | sí/sí/sí/sí |
| 57 | `l1_distance` | `sparsevec, sparsevec` | double precision | sí/sí/sí/sí |
| 58 | `l1_distance` | `vector, vector` | double precision | sí/sí/sí/sí |
| 59 | `l2_distance` | `halfvec, halfvec` | double precision | sí/sí/sí/sí |
| 60 | `l2_distance` | `sparsevec, sparsevec` | double precision | sí/sí/sí/sí |
| 61 | `l2_distance` | `vector, vector` | double precision | sí/sí/sí/sí |
| 62 | `l2_norm` | `halfvec` | double precision | sí/sí/sí/sí |
| 63 | `l2_norm` | `sparsevec` | double precision | sí/sí/sí/sí |
| 64 | `l2_normalize` | `halfvec` | halfvec | sí/sí/sí/sí |
| 65 | `l2_normalize` | `sparsevec` | sparsevec | sí/sí/sí/sí |
| 66 | `l2_normalize` | `vector` | vector | sí/sí/sí/sí |
| 67 | `sparsevec` | `sparsevec, integer, boolean` | sparsevec | sí/sí/sí/sí |
| 68 | `sparsevec_cmp` | `sparsevec, sparsevec` | integer | sí/sí/sí/sí |
| 69 | `sparsevec_eq` | `sparsevec, sparsevec` | boolean | sí/sí/sí/sí |
| 70 | `sparsevec_ge` | `sparsevec, sparsevec` | boolean | sí/sí/sí/sí |
| 71 | `sparsevec_gt` | `sparsevec, sparsevec` | boolean | sí/sí/sí/sí |
| 72 | `sparsevec_in` | `cstring, oid, integer` | sparsevec | sí/sí/sí/sí |
| 73 | `sparsevec_l2_squared_distance` | `sparsevec, sparsevec` | double precision | sí/sí/sí/sí |
| 74 | `sparsevec_le` | `sparsevec, sparsevec` | boolean | sí/sí/sí/sí |
| 75 | `sparsevec_lt` | `sparsevec, sparsevec` | boolean | sí/sí/sí/sí |
| 76 | `sparsevec_ne` | `sparsevec, sparsevec` | boolean | sí/sí/sí/sí |
| 77 | `sparsevec_negative_inner_product` | `sparsevec, sparsevec` | double precision | sí/sí/sí/sí |
| 78 | `sparsevec_out` | `sparsevec` | cstring | sí/sí/sí/sí |
| 79 | `sparsevec_recv` | `internal, oid, integer` | sparsevec | sí/sí/sí/sí |
| 80 | `sparsevec_send` | `sparsevec` | bytea | sí/sí/sí/sí |
| 81 | `sparsevec_to_halfvec` | `sparsevec, integer, boolean` | halfvec | sí/sí/sí/sí |
| 82 | `sparsevec_to_vector` | `sparsevec, integer, boolean` | vector | sí/sí/sí/sí |
| 83 | `sparsevec_typmod_in` | `cstring[]` | integer | sí/sí/sí/sí |
| 84 | `subvector` | `halfvec, integer, integer` | halfvec | sí/sí/sí/sí |
| 85 | `subvector` | `vector, integer, integer` | vector | sí/sí/sí/sí |
| 86 | `vector` | `vector, integer, boolean` | vector | sí/sí/sí/sí |
| 87 | `vector_accum` | `double precision[], vector` | double precision[] | sí/sí/sí/sí |
| 88 | `vector_add` | `vector, vector` | vector | sí/sí/sí/sí |
| 89 | `vector_avg` | `double precision[]` | vector | sí/sí/sí/sí |
| 90 | `vector_cmp` | `vector, vector` | integer | sí/sí/sí/sí |
| 91 | `vector_combine` | `double precision[], double precision[]` | double precision[] | sí/sí/sí/sí |
| 92 | `vector_concat` | `vector, vector` | vector | sí/sí/sí/sí |
| 93 | `vector_dims` | `halfvec` | integer | sí/sí/sí/sí |
| 94 | `vector_dims` | `vector` | integer | sí/sí/sí/sí |
| 95 | `vector_eq` | `vector, vector` | boolean | sí/sí/sí/sí |
| 96 | `vector_ge` | `vector, vector` | boolean | sí/sí/sí/sí |
| 97 | `vector_gt` | `vector, vector` | boolean | sí/sí/sí/sí |
| 98 | `vector_in` | `cstring, oid, integer` | vector | sí/sí/sí/sí |
| 99 | `vector_l2_squared_distance` | `vector, vector` | double precision | sí/sí/sí/sí |
| 100 | `vector_le` | `vector, vector` | boolean | sí/sí/sí/sí |
| 101 | `vector_lt` | `vector, vector` | boolean | sí/sí/sí/sí |
| 102 | `vector_mul` | `vector, vector` | vector | sí/sí/sí/sí |
| 103 | `vector_ne` | `vector, vector` | boolean | sí/sí/sí/sí |
| 104 | `vector_negative_inner_product` | `vector, vector` | double precision | sí/sí/sí/sí |
| 105 | `vector_norm` | `vector` | double precision | sí/sí/sí/sí |
| 106 | `vector_out` | `vector` | cstring | sí/sí/sí/sí |
| 107 | `vector_recv` | `internal, oid, integer` | vector | sí/sí/sí/sí |
| 108 | `vector_send` | `vector` | bytea | sí/sí/sí/sí |
| 109 | `vector_spherical_distance` | `vector, vector` | double precision | sí/sí/sí/sí |
| 110 | `vector_sub` | `vector, vector` | vector | sí/sí/sí/sí |
| 111 | `vector_to_float4` | `vector, integer, boolean` | real[] | sí/sí/sí/sí |
| 112 | `vector_to_halfvec` | `vector, integer, boolean` | halfvec | sí/sí/sí/sí |
| 113 | `vector_to_sparsevec` | `vector, integer, boolean` | sparsevec | sí/sí/sí/sí |
| 114 | `vector_typmod_in` | `cstring[]` | integer | sí/sí/sí/sí |

## 3. Integridad (Parte 4, producción, 2026-12-11 15:39:14.385336+00)

| Objeto | Esperado | Observado |
|---|---|---|
| `public.biblioteca_vectores` | 92,658 | **92,658** |
| `public.biblioteca_vectores_backup_ola18_20261210` | 92,513 | **92,513** |
| `public.biblioteca_vectores_ola18_jca_1987_01_backup` | 0 | **0** |
| `public.feature_flags` filas | 9 | **9** |
| `feature_flags` huella md5 | `d3ac8ca216813840e9ef9ed7f440a806` | **`d3ac8ca216813840e9ef9ed7f440a806`** |
| md5(`prosrc`) `buscar_biblioteca_v2` | `ad99a36b16681b09dc5a4a9f054422d6` | `ad99a36b16681b09dc5a4a9f054422d6` |
| md5(`prosrc`) `buscar_biblioteca_v3` | `014170b079719e734134dee986f7b28b` | `014170b079719e734134dee986f7b28b` |

Todo intacto: este chequeo no escribió nada.

## 4. Fe de erratas del PR #204 (`docs/security/2026-12-11-auditoria-permisos-public/AUDITORIA_PERMISOS_PUBLIC_RO.md`)

Por indicación del CLO, se rectifican dos cifras de **staging** de ese documento (ya fusionado; **no se modifica**, se corrige aquí):

| Cifra | Decía el PR #204 | Cifra correcta |
|---|---|---|
| Tablas de staging con `FORCE RLS` | 6 | **8** (`conversation_messages`, `conversation_sessions`, `expediente_embeddings`, `expedientes`, `feature_flags`, `study_artifacts`, `subscriptions`, `user_preferences`) |
| Tablas adicionales a `biblioteca_vectores` con el hallazgo de privilegios excedentes | 25 | **26** |

Las conclusiones de fondo del PR #204 no cambian.

## 5. Límites de esta evidencia

- Es una fotografía a 2026-12-11 ~15:38–15:43 UTC; no sustituye una verificación posterior a cualquier `REVOKE` futuro.
- El cruce con `.rpc(` es estático sobre el repositorio en `6bd659233b5a88ea6238f4b1db70b3c1e5fd3125`: no cubre clientes externos al repositorio (otros servicios, scripts locales ni llamadas directas con la clave `anon`). Antes de cualquier `REVOKE` convendría confirmar en los registros de la API que ningún cliente con rol `anon`/`authenticated` invoque esas cuatro funciones.
- El Auditor DevOps no ejecuta SQL ni fusiona PRs; este PR se abre sin fusionar y espera auditoría y autorización literal del CLO.

## 6. Huellas SHA-256

Las huellas de `PRECHEQUEO_VISTA_Y_FUNCIONES_RO.sql` y `PRECHEQUEO_VISTA_Y_FUNCIONES_RO_CRUDA.txt` se informan en el PR y en el reporte (un `.md` no puede contener su propia huella).

| Archivo | SHA-256 |
|---|---|
| `PRECHEQUEO_VISTA_Y_FUNCIONES_RO.sql` | 7dca5e0972b34152913dd44270c9ee2e990d6699e641afdc0f525b2d05142163 |
| `PRECHEQUEO_VISTA_Y_FUNCIONES_RO_CRUDA.txt` | 29216f6bf244d041236b378d3126b02473affcfbf643cb5f0be5749bdc686974 |
