# REMEDIACIÓN DE PRIVILEGIOS SOBRE `public.biblioteca_vectores` (producción)

Autorizada expresamente por el CLO. Producción `thgrhueckkjdutjvcufp`. Evidencia: `REVOKE_PRIVILEGIOS_BIBLIOTECA_VECTORES.sql` (texto ejecutado) y `REVOKE_PRIVILEGIOS_BIBLIOTECA_VECTORES_CRUDA.txt` (salidas crudas sin editar). Migración versionada: `supabase/migrations/20261211041600_revoke_biblioteca_vectores_privileges.sql`.

## Sentencias ejecutadas (únicas escrituras)

```sql
REVOKE SELECT ON TABLE public.biblioteca_vectores FROM auditor_devops_ro;
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLE public.biblioteca_vectores FROM anon, authenticated;
```

No se revocó `SELECT` a `anon` ni `authenticated` (no lo tenían), no se alteró ninguna política RLS y no se tocó ninguna fila.

## ANTES (`BEGIN READ ONLY`, `now()` `2026-12-11T04:15:44.131956+00:00`)

- `auditor_devops_ro`: no superusuario, `rolinherit` sí, `rolcanlogin` **sí**, sin `bypassrls`/`createrole`/`createdb`/`replication`; **sin membresías** de grupo (`grupo_miembro` nulo).
- `relacl`: `{postgres=arwdDxtm/postgres,anon=Dxtm/postgres,authenticated=Dxtm/postgres,service_role=arwdDxtm/postgres,auditor_devops_ro=r/postgres}`.
- `auditor_devops_ro`: `SELECT`. `anon` y `authenticated`: `TRUNCATE`, `REFERENCES`, `TRIGGER`, `MAINTAIN` (sin SELECT/INSERT/UPDATE/DELETE). Sin concesión a `PUBLIC`. `service_role` y `postgres`: privilegios completos.
- RLS activo (`relrowsecurity` true); única política `service_only_biblioteca` (ALL, `auth.role() = 'service_role'`).
- Conteos: `biblioteca_vectores` 92,658; respaldo C9 92,513; tabla del paso 0 0; `feature_flags` 9 filas `d3ac8ca216813840e9ef9ed7f440a806`; `v2` `ad99a36b16681b09dc5a4a9f054422d6`; `v3` `014170b079719e734134dee986f7b28b`.

## DESPUÉS (`BEGIN READ ONLY`, `now()` `2026-12-11T04:16:26.058542+00:00`)

- `relacl`: `{postgres=arwdDxtm/postgres,service_role=arwdDxtm/postgres}`.
- `has_table_privilege`: `auditor_devops_ro` sin ningún privilegio (SELECT `false`); `anon` y `authenticated` sin `TRUNCATE`, `TRIGGER`, `REFERENCES` ni `MAINTAIN` (ni SELECT/INSERT/UPDATE/DELETE); `service_role` conserva todos.
- `information_schema.role_table_grants` no muestra filas para `auditor_devops_ro`, `anon`, `authenticated` ni `PUBLIC`.
- Sin cambios: RLS y política (idénticos al ANTES), conteos (92,658 / 92,513 / 0), `feature_flags` (9 filas, misma huella), `buscar_biblioteca_v2` y `buscar_biblioteca_v3` (mismos md5). Comparación ANTES = DESPUÉS en esos campos: idéntica.

## Notas

- RLS no protege `TRUNCATE`: antes de este cambio, `anon` y `authenticated` podían vaciar la tabla por la API si PostgREST exponía la operación. El cambio cierra ese riesgo para esta tabla. No se revisaron otras tablas (fuera del alcance de la orden).
- `rolcanlogin` de `auditor_devops_ro` sigue en `true`: no se cambió (no autorizado). Sin `SELECT` en `biblioteca_vectores` ni en el respaldo C9 el rol ya no lee esas tablas.
- No se versiona rollback a propósito: re-otorgar `TRUNCATE`/`TRIGGER`/`REFERENCES`/`MAINTAIN` a `anon`/`authenticated` exige orden literal del CLO (ningún workflow de CI exige un archivo por migración).
- La migración es idempotente; los `REVOKE` ya están aplicados en producción, por lo que al correr la migración no hay cambio. No se aplicó en staging.

## Huellas SHA-256 (calculadas desde disco, texto LF)

| Archivo | SHA-256 |
|---|---|
| `20261211041600_revoke_biblioteca_vectores_privileges.sql` | `25de31255e9f5640e5d3d45133f3a27ca2857c8b2eae72e9c22365a62e1f5788` |
| `REVOKE_PRIVILEGIOS_BIBLIOTECA_VECTORES.sql` | `d666b9023cacdb6f0daf07cbe28007f32575d3803ee13dc508e4e0f0b82c8eb6` |
| `REVOKE_PRIVILEGIOS_BIBLIOTECA_VECTORES_CRUDA.txt` | `ed673de1f95a2cbc44396b9cc22f7f95fa5c95c793846ef940a8276f6865e871` |

La huella de este `.md` se informa fuera de él (en el PR).
