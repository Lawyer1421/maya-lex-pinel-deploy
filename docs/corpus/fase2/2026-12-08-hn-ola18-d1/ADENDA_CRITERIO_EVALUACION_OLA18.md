# ADENDA AL CRITERIO DE EVALUACIÓN OLA 18 — previa a la carga

Complementa `CRITERIO_EVALUACION_OLA18.md` (que conserva su texto y su firma). Lote `OLA18_JCA_1987_01` (Ley de la Jurisdicción de lo Contencioso Administrativo, Decreto 189-87), manifiesto SHA-256 `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379`, 145 filas. **La carga de OLA 18 sigue estrictamente detenida**; esta adenda no la autoriza.

## 1. Decisión escrita del CLO sobre el efecto contexto mientras no entre R4

El CLO deja constancia expresa de que la mejora de contexto **R4 aún no está desplegada en `main`** (una búsqueda de «R4» en el historial de `origin/main` al 2026-12-10 no halló un commit de esa mejora). En consecuencia el CLO **autoriza evaluar e incorporar OLA 18** bajo el pipeline vigente de recuperación (`buscar_biblioteca_v2`, `buscar_biblioteca_v3` y similitud coseno exacta), **sin condicionar la carga a la entrada de R4**, y difiere la medición de R4 a su propio ciclo auditado.

Alcance de esta decisión: no se mide la ruta completa de la aplicación (fusión, rerank, `k` final, clasificador `PRIMARY`/`CONTEXT`). Con el clasificador de `main`, las filas de la nueva ley pueden operar como `CONTEXT` hasta R4, como ya ocurrió con OLA 17.

## 2. Regla explícita GO / NO-GO

**GO** (deben cumplirse las tres):

- **(a)** Conteo post-carga exacto en `public.biblioteca_vectores` = **92,658** filas (92,513 preexistentes intactas + 145 de OLA 18: 133 vigentes y 12 derogadas), con `feature_flags` sin cambios (9 filas, huella `d3ac8ca216813840e9ef9ed7f440a806`) y `buscar_biblioteca_v2` / `buscar_biblioteca_v3` sin cambios (md5 de `prosrc` `ad99a36b16681b09dc5a4a9f054422d6` y `014170b079719e734134dee986f7b28b`).
- **(b)** `buscar_biblioteca_v3` (rangos 1..20) devuelve **20/20** en las 30 consultas y coincide 1:1 en ids y orden con la proyección esperada: 23 consultas sin cambio respecto de la línea base y 7 consultas (10, 11, 12, 25, 26, 28, 30) con las entradas de JCA proyectadas en `TOP25_EXACTO_PRECARGA_OLA18.json`.
- **(c)** El Top-25 exacto sin índice (rangos 1..25) reproduce 1:1 en las 30 consultas la proyección «con lote» de `TOP25_EXACTO_PRECARGA_OLA18.json`.

**NO-GO inmediato:** cualquier conteo distinto de 92,658; alteración de las huellas de las filas preexistentes (huellas por colección de `RESPALDO_C9_OLA18`, global `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf`, sobre las 92,513 filas preexistentes); cambio no autorizado en `feature_flags`, `v2` o `v3`; o cualquier discrepancia de ids o rangos en `v3` o en el Top-25 exacto frente a lo proyectado.

**Reversión controlada ante NO-GO** (solo por orden literal del CLO; el paso 99 del paquete es la reversión del lote y no se ejecuta sin esa orden):

1. Primaria: reposición lógica desde `public.biblioteca_vectores_backup_ola18_20261210` (copia completa de las 92,513 filas, huellas verificadas).
2. Último recurso: el punto de restauración físico de Supabase `2026-12-10T08:19:29Z` (tipo `PHYSICAL`, declarado por el CLO). **Advertencia:** una restauración física devuelve toda la base a ese instante y **elimina también la tabla de respaldo C9** (creada a las 16:11Z) y cualquier escritura legítima posterior; por eso solo procede si la reposición lógica es imposible y tras evaluar lo escrito desde esa hora.

## 3. Regla de `buscar_biblioteca_v2` alineada con §6 de la Enmienda de OLA 17

En línea con §6 de `ENMIENDA_CRITERIO_C_OLA17.md`: `v2` opera con `hnsw.ef_search = 40`, post-filtrado y `least(limite, 20)`, y ya en la línea base previa devuelve menos de 20 filas en 19 de 30 consultas y 0 filas en 5 (consultas 4, 6, 10, 11 y 25). Toda variación post-carga atribuible al recorrido aproximado HNSW con `ef_search = 40` se registra con id, rango exacto y similitud, se audita en `BEGIN READ ONLY` ampliando `ef_search` (100 y 200) y se clasifica aparte de las diferencias atribuibles a la entrada de filas del lote; **no invalida** el resultado de `v3` ni del Top-25 exacto.

## 4. Protocolo obligatorio posterior a la carga (solo lectura)

Tras la ejecución de los pasos 0 a 3 (**sin paso 99**):

1. Verificación en `BEGIN READ ONLY`: conteo 92,658; desglose OLA 18 = 133 vigentes / 12 derogadas; integridad de las 92,513 filas previas (huellas por colección frente a `RESPALDO_C9_OLA18`); huellas de `v2`, `v3` y `feature_flags`.
2. Batería «DESPUÉS» de 30 consultas (`v2` y `v3`), en 3 pasadas en `BEGIN READ ONLY`, con salidas crudas íntegras, rangos 1..20 e ids y similitudes completos.
3. Top-25 exacto post-carga sin índice (rangos 1..25), con `SET LOCAL enable_indexscan = off` y `enable_bitmapscan = off`.
4. Dictamen comparativo 1:1 contra el Criterio y esta adenda, con las huellas SHA-256 de todos los archivos calculadas desde disco.

Toda consulta de base de datos de este protocolo se ejecuta dentro de `BEGIN READ ONLY; … COMMIT;` y se archiva su salida cruda íntegra.

## 5. Redacción normativa completa de la Sección §5 del Criterio

> **§5 (texto normativo definitivo).** *Firma y requisitos previos a la ejecución.* La carga de OLA 18 (`OLA18_JCA_1987_01`, 145 filas) solo puede ejecutarse cuando concurran, de forma acumulativa:
>
> 1. **Cierre conforme de OLA 17** por el Auditor DevOps.
> 2. **Respaldo C9 propio** de `biblioteca_vectores` con 92,513 filas, verificado: tabla `public.biblioteca_vectores_backup_ola18_20261210` (92,513 filas e ids distintos, huellas por colección y huella global idénticas a las de producción, RLS activado y sin permisos para `anon` ni `authenticated`).
> 3. **Orden literal separada del CLO**, sin paso 99.
> 4. **Línea base, criterio y adenda inalterados:** los archivos de la línea base (`PRECHEQUEO_Y_BATERIA_30_ANTES_PROD_OLA18.json`, `TOP25_EXACTO_PRECARGA_OLA18.json`), `CRITERIO_EVALUACION_OLA18.md` y esta adenda deben conservar las huellas SHA-256 de §6 y de la tabla siguiente.
> 5. **Pre-chequeo inmediato** en `BEGIN READ ONLY` el mismo día de la ejecución: 92,513 filas, 100 de OLA 17, 0 de OLA 18, huellas de `v2`, `v3` y `feature_flags` iguales a las de la línea base.
>
> **Trazabilidad de las 30 consultas.** Las 30 consultas testigo son los embeddings almacenados de filas fijadas por id; sus vectores completos (384 dimensiones, el tamaño real de `vector(384)`) están archivados en `VECTORES_30_CONSULTAS_OLA18.json` con su SHA-256 individual, y se verificó en producción que coinciden byte a byte con los almacenados. Las consultas 10 y 11 usan un vector idéntico (por eso comparten resultados).
>
> **Alcance de la validación post-carga.** Valida, para esas 30 consultas, la composición y el orden del Top-20 de `v3` y del Top-25 exacto, el conteo, la integridad de las filas preexistentes y la inalterabilidad de `feature_flags`, `v2` y `v3`. No valida la calidad jurídica de cada respuesta, ni la ruta completa de la aplicación, ni R4. El criterio por ID no se revisa después de la carga.

## 6. Trazabilidad de vectores y aceptación escrita del CLO

- `VECTORES_30_CONSULTAS_OLA18.json` — SHA-256 `31f208869ce0a4dfb1e5eca1676b7c64846e8dd80eb431490e3a5e6f06aa6329`.
- El CLO acepta expresamente que **la prueba real definitiva en producción es la batería posterior a la carga ejecutada contra esas 30 consultas** (§4), y que el Top-25 exacto «con lote» previo es una proyección calculada fuera de la base (fusión local exacta, validada contra pgvector con error máximo de 1.5e-7) y no un resultado observado.

### Huellas SHA-256 (calculadas desde disco al firmar)

| Archivo | SHA-256 |
|---|---|
| `CRITERIO_EVALUACION_OLA18.md` | `66b37667639415701be26fbe59ce9d282a6ce1ad61ccfdf538a838a431aa9032` |
| `PRECHEQUEO_Y_BATERIA_30_ANTES_PROD_OLA18.json` | `dd7cd830787e25577626cb0350a08401c0ae6c4952844258889a1766a06ef21e` |
| `TOP25_EXACTO_PRECARGA_OLA18.json` | `b07d3269abd080719aaab68a5469bbce7f9d36d01c22df2253bdb82c9080805d` |
| `VECTORES_30_CONSULTAS_OLA18.json` | `31f208869ce0a4dfb1e5eca1676b7c64846e8dd80eb431490e3a5e6f06aa6329` |
| `VECTORES_30_CONSULTAS_OLA18_VERIFICACION.sql` | `9e2d61b0dfb416793bb05557d79e3aa8ed3bb1ef3bb81a997810c55764514c9f` |
| `VECTORES_30_CONSULTAS_OLA18_VERIFICACION_CRUDA.txt` | `a39c4f53ca4e1c9c75292d595b8ba578fbe620e6d2702573fd65266b2812a30e` |
| `RESPALDO_C9_OLA18.sql` | `ba58aac31065a4f89d9196400f6eef998cb871fa811dc33d2f56aa9c884dfd0e` |
| `RESPALDO_C9_OLA18.json` | `be7c6703c07600e785fa7e9ead84a9dc7eab08d49668aa16376347dec1f7eee5` |
| `RESPALDO_C9_OLA18.md` | `2b1ad2eb8ce2787c1e9dd0a375a0974cbcebee7e1849a2d2685096c94e0eb8f8` |
| `VERIFICACION_CRUDA_C9_Y_PRECHEQUEO_OLA18.sql` | `b03223f69e9816f45e7b8502bc7886d9c389e24a6cf9af9132dba9f56e4dcb02` |
| `VERIFICACION_CRUDA_C9_Y_PRECHEQUEO_OLA18.txt` | `3dd2c6e1c4db3b726dcf2aac368da6ddeeb25ee21eb53628492bb1496179bd57` |
| `VERIFICACION_CRUDA_C9_Y_PRECHEQUEO_OLA18.json` | `4c664f3083d3a2ec07bf0ba813557423574dc8a46e1713bb00b1ec08c1258a17` |
| `VERIFICACION_CRUDA_C9_Y_PRECHEQUEO_OLA18.md` | `5680a7f870bc2c9a7ccd944628534438b31b17f3d9915b2dff13d7bd026019c5` |

La huella de esta adenda se informa fuera de ella.

**ADENDA CRITERIO OLA 18 FIRMADA POR CLO (2026-12-10T19:59:20Z, Abg. y Not. Fredy Omar Pinel Flores, CLO)**

Regla de gobernanza vigente: los PRs y merges los ejecuta exclusivamente el Auditor DevOps. Esta adenda no ejecuta ni autoriza escrituras en staging o producción, cambios en `feature_flags`, el paso 99, la carga de OLA 18 ni acciones sobre el PR #200.
