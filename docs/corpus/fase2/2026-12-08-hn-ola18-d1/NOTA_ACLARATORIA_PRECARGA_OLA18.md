# NOTA ACLARATORIA PREVIA A LA CARGA DE OLA 18

Complementa `CRITERIO_EVALUACION_OLA18.md` y `ADENDA_CRITERIO_EVALUACION_OLA18.md`, que conservan su texto y su firma. Lote `OLA18_JCA_1987_01` (Ley de la Jurisdicción de lo Contencioso Administrativo, Decreto 189-87), manifiesto SHA-256 `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379`, 145 filas (133 vigentes y 12 derogadas). **La carga de OLA 18 sigue estrictamente detenida**; esta nota no la autoriza.

## 1. Actualización de la huella del `.md` de verificación

La tabla de huellas de la Adenda cita para `VERIFICACION_CRUDA_C9_Y_PRECHEQUEO_OLA18.md` la huella `5680a7f870bc2c9a7ccd944628534438b31b17f3d9915b2dff13d7bd026019c5`. Ese archivo se amplió después de la Adenda (captura del punto de restauración y permiso de lectura del Auditor). La huella vigente, verificada desde disco, es:

`0e8066f967e21d4f217a76c531b62c564fb9e7269495fee6075aa533597409f5`

Esta nota sustituye la referencia previa por la vigente. El texto de la Adenda no se edita; rige esta nota.

## 2. Alcance del rol del Auditor DevOps

Se aclara y rectifica la línea de cierre de la Adenda («los PRs y merges los ejecuta exclusivamente el Auditor DevOps»; la misma frase figura al final del Criterio): el Auditor DevOps ejerce **exclusivamente funciones de auditoría y verificación y no ejecuta merges** en GitHub. Esta rectificación es la voluntad expresa del CLO y rige sobre aquella línea.

## 3. Exclusión de OLA 18 en la comparación post-carga de huellas

La verificación posterior a la carga de la integridad de las **92,513 filas preexistentes** y de las huellas por colección (incluida la huella global `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf`) **excluye expresamente las 145 filas nuevas de `OLA18_JCA_1987_01`**. Las huellas se calculan sobre el conjunto de filas preexistentes (ids presentes en `public.biblioteca_vectores_backup_ola18_20261210`), de modo que el incremento legítimo de la colección que recibe el lote no produzca un NO-GO falso. Cualquier alteración de una fila preexistente sigue siendo NO-GO. El conteo total esperado se mantiene en 92,658.

## 4. Procedimiento escrito de reversión

Cada vía exige su **propia orden literal separada del CLO**.

- **Vía 1 — Reversión selectiva quirúrgica** (primaria ante fallo de validación funcional o duplicidad): eliminación controlada (`DELETE`) exclusivamente de las 145 filas identificadas con `OLA18_JCA_1987_01`, verificando contra `public.biblioteca_vectores_backup_ola18_20261210` la restitución exacta de 92,513 filas y la huella global `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf`.
- **Vía 2 — Reposición lógica desde el respaldo C9** (ante alteración de filas preexistentes): restauración lógica completa desde `public.biblioteca_vectores_backup_ola18_20261210` (92,513 filas).
- **Vía 3 — Restauración física de Supabase** (último recurso): retorno al punto físico `2026-12-10T08:19:29Z` (`PHYSICAL`). Elimina los objetos creados después de esa hora, incluida la tabla de respaldo C9 (creada a las 16:11Z).
- **Cláusula de autorización:** ninguna de las tres vías puede ejecutarse de oficio. El paso 99 del paquete no se ejecuta sin esa orden.

Esta nota ordena las vías (selectiva primero, luego lógica, luego física) y complementa el §2 de la Adenda, que listaba la reposición lógica como primaria.

## 5. Constancia sobre permisos preexistentes

Se toma nota de que `anon` y `authenticated` tienen sobre `public.biblioteca_vectores` los permisos preexistentes `TRUNCATE`, `TRIGGER`, `REFERENCES` y `MAINTAIN` (constan en `VERIFICACION_CRUDA_C9_Y_PRECHEQUEO_OLA18.md`). Su remediación queda agendada en un PR de seguridad independiente, fuera del alcance de OLA 18. No se modifican en esta nota.

## 6. Permiso del Auditor sobre el respaldo C9

Por autorización del CLO, y dado que el Auditor DevOps confirmó por escrito que no se conectará a la base de datos y que el respaldo C9 tiene RLS activo sin políticas, se revocó `SELECT` sobre `public.biblioteca_vectores_backup_ola18_20261210` a `auditor_devops_ro` (que había concedido `GRANT_SELECT_AUDITOR_C9_OLA18.sql`). Verificado en `BEGIN READ ONLY`: `has_table_privilege` = `false` y cero privilegios del rol en `role_table_grants`. Evidencia: `ROLES_Y_REVOKE_AUDITOR_C9_OLA18.sql` y `ROLES_Y_REVOKE_AUDITOR_C9_OLA18_CRUDA.txt`. La inspección de `pg_roles` mostró que el rol tiene `rolcanlogin = true` (sin superusuario, sin `bypassrls`); se informa sin cambiarlo.

**NOTA ACLARATORIA OLA 18 FIRMADA POR CLO (2026-12-11T02:08:28Z, Abg. y Not. Fredy Omar Pinel Flores, CLO)**

Esta nota no ejecuta ni autoriza escrituras en staging o producción, cambios en `feature_flags`, el paso 99, la carga de OLA 18 ni acciones sobre el PR #200.
