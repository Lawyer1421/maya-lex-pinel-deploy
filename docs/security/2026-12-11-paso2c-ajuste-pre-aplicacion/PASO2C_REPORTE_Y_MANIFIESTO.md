# PASO 2C — Ajuste fail-closed, rollbacks y manifiesto SHA-256 (orden t1036u)

**Estado:** PASO2C PENDIENTE DE FIRMA DEL CLO

Este documento es el pliego del manifiesto `supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json`. No ejecuta ni autoriza escrituras en producción ni en staging. El Auditor DevOps no aplica nada: la aplicación y cualquier rollback exigen orden literal separada del CLO.

## 1. Alcance

Cuatro migraciones endurecidas (fail-closed), cuatro rollbacks individuales, un manifiesto y tres archivos de evidencia. No se tocaron `public.buscar_biblioteca_v3` (huella y proacl idénticos antes y después), los parámetros `hnsw.*`, Stripe ni los respaldos OLA 18.

## 2. Producción (solo lectura, `BEGIN READ ONLY` … `ROLLBACK`)

Invariantes ANTES (2026-12-12 00:56:17 UTC) y DESPUÉS (01:00:46 UTC) idénticos:

| Invariante | Valor |
|---|---|
| `biblioteca_vectores` | 92,658 |
| respaldo C9 | 92,513 |
| respaldo paso 0 | 0 |
| `feature_flags` | 9 filas, huella `d3ac8ca216813840e9ef9ed7f440a806` |
| md5(prosrc) `luna_liquidar_costo` | `259ac59b9598c2ba2fd1d4aa36064288` |
| md5(prosrc) `luna_reservar_costo` | `415f29ee765333cef7ae16cd7bbc4399` |
| md5(prosrc) `buscar_biblioteca_v2` | `ad99a36b16681b09dc5a4a9f054422d6` |
| md5(prosrc) `buscar_biblioteca_v3` | `014170b079719e734134dee986f7b28b` |
| proacl de v3 | `{postgres=X/postgres,service_role=X/postgres}` |

### 2.1 ADMIN OPTION sobre `auditor_devops_ro`

`postgres` no es superusuario, tiene CREATEROLE y es miembro de `auditor_devops_ro` con `admin_option = true` (otorgante `supabase_admin`), `inherit_option = false`, `set_option = false`. `pg_has_role(..., 'MEMBER')` = true; USAGE = false; SET = false. Conclusión: `ALTER ROLE auditor_devops_ro NOLOGIN` (migración 4c) y `ALTER ROLE auditor_devops_ro LOGIN` (rollback 4c) son viables como `postgres` en ambos sentidos. Ambos sentidos se confirmaron además en el ensayo, con la misma estructura de membresía.

## 3. Staging (solo lectura)

- `vector` 0.8.2 instalada en el esquema `public`; el tipo es `public.vector`.
- Presentes: `buscar_biblioteca_v2` (proacl NULL) y `buscar_biblioteca_v3`; tablas `billing_duplicate_attempts`, `billing_state_transitions`, `billing_verification_attempts`, `feature_flags`, `paypal_events`, `queries_log`, `subscriptions`.
- Ausentes: `luna_liquidar_costo`, `luna_reservar_costo`, `buscar_biblioteca`, `buscar_conocimiento_comunidad`, `buscar_plantilla`, `consultas`, `plantillas_juridicas`, `vectores_conocimiento`, `luna_costos_diarios`, la vista `v_biblio_posible_anon_erronea` y el rol `auditor_devops_ro`.
- Consecuencia: las cuatro migraciones **abortarán en staging por diseño** (fail-closed); staging no es destino de este paquete.

## 4. Migraciones endurecidas

Todas: `BEGIN; … COMMIT;`, sin guardas de omisión; un bloque `DO` compara el estado final exacto (ACL como conjuntos ordenados) y, ante cualquier diferencia, `RAISE EXCEPTION` revierte toda la transacción.

- **Paso 3:** `search_path = pg_catalog, pg_temp` en `luna_liquidar_costo` y `luna_reservar_costo`; aserciones de existencia, proconfig exacto, md5(prosrc), SECURITY DEFINER y proacl `postgres` + `service_role`.
- **Paso 4a:** `GRANT EXECUTE … TO service_role` (v2 primero) y `REVOKE EXECUTE … FROM PUBLIC, anon, authenticated` en las 4 funciones de búsqueda; aserciones de ACL exacto, sin grantee PUBLIC.
- **Paso 4b:** revoca TRUNCATE, TRIGGER, REFERENCES y MAINTAIN a `anon` y `authenticated` en 10 tablas y la vista; `security_invoker = true` en la vista; revoca esos cuatro privilegios a `service_role` en `luna_costos_diarios`; ajusta `ALTER DEFAULT PRIVILEGES` de `postgres` en `public`; aserciones de relacl, reloptions y `pg_default_acl`.
- **Paso 4c:** `ALTER ROLE auditor_devops_ro NOLOGIN`, revoca SELECT sobre `feature_flags` y USAGE sobre el esquema `public`; aserción de ausencia de entrada explícita.

## 5. Rollbacks

Cuatro archivos en `supabase/rollbacks/`, cada uno con verificación fail-closed. Resultado del ensayo: los rollbacks 3, 4b y 4c restituyen el estado previo **exactamente**. El rollback 4a restituye todo salvo un matiz, **documentado y aprobado por el CLO**: `buscar_biblioteca_v2` tenía `proacl` NULL (ACL por defecto) y un GRANT/REVOKE no puede restituir NULL; queda con un proacl explícito funcionalmente equivalente (`=X/postgres,postgres=X/postgres`). Recrear la función para obtener NULL cambiaría su OID y su queryid en `pg_stat_statements`, por lo que no se hace. El rollback 4a otorga `EXECUTE` solo a PUBLIC, sin entradas explícitas a anon/authenticated.

## 6. Ensayo con pgvector real

- Clúster portátil temporal: PostgreSQL 17.12 (x86_64-windows, msvc-19.44), puerto 55433, base `maya_lex_paso2c_desechable`. Producción corre 17.6 (diferencia declarada).
- pgvector 0.8.0 real, esquema `public` (`SELECT extname, extversion FROM pg_extension WHERE extname='vector'` → `vector | 0.8.0`). DLL `vector.dll` SHA-256 `c200fe95…0e96`, zip `vector.v0.8.0-pg17.6.zip` SHA-256 `4ade2b13…751f`, repositorio `andreiramani/pgvector_pgsql_windows`, autorizado expresamente por el CLO.
- Réplica de estructura desde catálogo de producción (no es un volcado); `postgres` sin superusuario y con ADMIN OPTION sin INHERIT/SET, como en producción.
- Resultados: aserciones pasan en aplicación y rollbacks; la reaplicación es idempotente (fotos B = B2); secuencia 4 migraciones → 4 rollbacks inversos → BASE (única diferencia: proacl de v2, ver §5) → reaplicación (FINAL = REAPLICADAS); `buscar_biblioteca_v3` idéntica en todas las fotos; con vector real v2, `buscar_biblioteca` y v3 devuelven filas para `service_role`; pruebas `SET ROLE` y sombreado con `pg_temp.luna_costos_diarios` sin cambio de salida.
- **Falla simulada:** 7 casos (ACL extra, funciones, tabla y rol ausentes) abortan con excepción y la transacción se revierte por completo (fotos idénticas).
- Clúster destruido (`DROP DATABASE`; 0 bases restantes; servidor detenido; directorios borrados).

## 7. Hallazgos

1. `luna_liquidar_costo` con `delta` NULL deja el acumulado del día en 0 (`greatest(0, x + NULL)`): preexistente, no cambia con el Paso 3.
2. `REVOKE USAGE ON SCHEMA public FROM auditor_devops_ro` no lleva el USAGE efectivo a falso porque `public` otorga USAGE a PUBLIC; el control real es `NOLOGIN`.
3. Las migraciones abortan en staging por diseño (§3).

## 8. Omisiones y descartes

Omisiones de salidas de producción o staging: **0**. Una corrida previa con sustituto del tipo vector fue **descartada** y reemplazada por la corrida con pgvector real archivada en la cruda.

## 9. Huellas SHA-256 (bytes LF, coinciden con los blobs commiteados y con el manifiesto)

Migraciones (requieren firma):

| Orden | Archivo | Bytes | SHA-256 |
|---|---|---|---|
| 1 | `supabase/migrations/20261211120000_paso3_luna_search_path.sql` | 3036 | `7218726617af1af2cb67b68eb0b79e044a1d9015e7c7b67b3f69652f2a10bb6e` |
| 2 | `supabase/migrations/20261211120100_paso4a_harden_functions_execute.sql` | 3936 | `4b34d4cb025e782218c2adab51a87b03fd6a8a5804452278f21c57aa3291bb71` |
| 3 | `supabase/migrations/20261211120200_paso4b_harden_tables_view_defaults.sql` | 7714 | `ca8373c77730affc3a197ebe62363456647888cc01ae6b22f2f01945acf7101f` |
| 4 | `supabase/migrations/20261211120300_paso4c_harden_auditor_devops_ro.sql` | 3020 | `9999b6c6dfa6c1977782eceab2d9092ac638f79af9889b6a3ca4a584fc61c030` |

Rollbacks (orden 99, no los ejecuta el ejecutor):

| Archivo | Bytes | SHA-256 |
|---|---|---|
| `supabase/rollbacks/20261211120000_paso3_luna_search_path_rollback.sql` | 1487 | `4b568ecaa4803fc12056c16ec0f98453d982a9d29742b14ffb5d0b68207163dd` |
| `supabase/rollbacks/20261211120100_paso4a_harden_functions_execute_rollback.sql` | 3001 | `9c10ce2b662f0b5f8038ea0faf75621141b82281f36122fb97da79d5cf70bfbe` |
| `supabase/rollbacks/20261211120200_paso4b_harden_tables_view_defaults_rollback.sql` | 5310 | `bb2912aaea8eaa9579e1b1b990b5336d6e237ad645767f6f659d4631ae1ac750` |
| `supabase/rollbacks/20261211120300_paso4c_harden_auditor_devops_ro_rollback.sql` | 1570 | `b719898e3985964b421a6357040d1bb9164bb4ce3f2eaa9ec93a0ced6b1f3799` |

Manifiesto `supabase/manifiestos/MANIFIESTO_PASO2C_SEGURIDAD.json`: 2719 bytes, SHA-256 `f056b46bcfadf7b50283047a6c3fbc2cdbea5bd1c15d591f30cc672045d79125`.

Nota: con `core.autocrlf=true` en Windows, los hashes se calculan sobre bytes LF; verificar siempre desde un checkout LF.

## 10. Higiene

Sin cadenas de conexión, credenciales, JWT, datos de usuarios de autenticación, correos, direcciones IP ni rutas absolutas locales.

## 11. Firma

Para que `ejecutar-sql.ts` acepte las migraciones, el CLO debe reemplazar la línea de estado por `**Estado:** PASO2C FIRMADA` en un commit posterior, tras lo cual las huellas citadas arriba siguen siendo las exigidas.
