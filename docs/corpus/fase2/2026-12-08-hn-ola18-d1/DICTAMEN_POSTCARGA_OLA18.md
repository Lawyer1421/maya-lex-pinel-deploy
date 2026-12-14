# DICTAMEN POST-CARGA — OLA 18 (`OLA18_JCA_1987_01`)

Ley de la Jurisdicción de lo Contencioso Administrativo, Decreto 189-87. Manifiesto SHA-256 `958d01232b62b2cb75b1a5203b5475443381f2295251a09df1684fbfac65a379`. Producción `thgrhueckkjdutjvcufp`. Emitido 2026-12-11T04:02:50Z por Claude Code a partir de verificaciones de solo lectura; no es una firma del CLO ni sustituye la decisión del Auditor DevOps (que audita y verifica; no ejecuta SQL ni merges).

# VEREDICTO: **GO**

Se cumplen las tres condiciones GO de la Adenda §2 y ninguna causal de NO-GO inmediato. El Criterio (§5, requisitos previos) y la Nota Aclaratoria se cumplieron: ejecución solo de los pasos 0–3, sin paso 99, sin reversión, sin cambios en `feature_flags`, `buscar_biblioteca_v2` ni `buscar_biblioteca_v3`.

## 1. Cruce con la regla GO / NO-GO (Adenda §2, con la exclusión de la Nota Aclaratoria §3)

| Condición | Resultado | Evidencia |
|---|---|---|
| **(a)** Conteo exacto 92,658 = 92,513 preexistentes intactas + 145 de OLA 18 (133 vigentes, 12 derogadas) | **CUMPLE**: 92,658 filas y 92,658 ids distintos; 145 de OLA 18 (133/12, V5, `sha_ok` 145); preexistentes 92,513 con md5 de ids `b36de82bf774d50520c1ca0578ac64bb` | `VERIFICACION_POSTCARGA_INTEGRIDAD_OLA18.md` |
| (a) Huellas de las 92,513 preexistentes (excluyendo las 145 de OLA 18) | **CUMPLE**: huellas por colección y global `1d5a6d078ff8588e1b6d6b765a091c54bbba6c108c29dfaed187dab8f1435fbf` idénticas a las del respaldo C9 (fila completa, incl. embeddings) | ídem |
| (a) `feature_flags` 9 filas `d3ac8ca216813840e9ef9ed7f440a806`; `v2` `ad99a36b16681b09dc5a4a9f054422d6`; `v3` `014170b079719e734134dee986f7b28b` | **CUMPLE** (verificado en la integridad, en las 3 pasadas de la batería y en el Top-25) | ídem; `BATERIA_30_DESPUES_PROD_OLA18.md` |
| **(b)** `buscar_biblioteca_v3` (1..20): 20/20 en las 30 consultas, 1:1 en ids y orden con la proyección (23 sin cambio + 7 con JCA) | **CUMPLE**: 30/30 con 20 filas; ids y orden idénticos a la proyección; similitudes dentro de 1.1e-07 (tolerancia 1e-6); las 23 sin cambio idénticas a la línea base ANTES; 3 pasadas idénticas (60/60 listas) | `BATERIA_30_DESPUES_PROD_OLA18.md` |
| **(c)** Top-25 exacto sin índice (1..25) reproduce 1:1 la proyección «con lote» | **CUMPLE**: 30/30 idénticos en ids, orden y rangos; diferencia máxima de similitud 1.09e-07; JCA 111 #23 (consultas 10 y 11), JCA 84 #22 y JCA 73 #23 (consulta 12) | `TOP25_EXACTO_POSTCARGA_OLA18.md` |

NO-GO inmediato — ninguna causal: conteo ≠ 92,658 (no); alteración de huellas de preexistentes (no); cambio no autorizado en `feature_flags`/`v2`/`v3` (no); discrepancia de ids o rangos en `v3` o en el Top-25 (no).

## 2. Cruce con el Criterio por ID (7 consultas con movimiento)

| Consulta | Entradas de JCA observadas en `v3` Top-20 | Observadas en Top-25 exacto |
|---|---|---|
| 10 (CF 120-A), 11 (CF 175) | JCA 131 #13 | JCA 131 #13, JCA 111 #23 |
| 12 (CF 196) | JCA 118 #16 | JCA 118 #16, JCA 84 #22, JCA 73 #23 |
| 25 (LOAT 202) | JCA 131 #18 | JCA 131 #18 |
| 26 (LOAT 38) | JCA 7 #6 | JCA 7 #6 |
| 28 (Niñez 37) | JCA 26 #13 | JCA 26 #13 |
| 30 (RLMUN 21) | JCA 130 #19 | JCA 130 #19 |

Coinciden con la proyección firmada. Las otras 23 consultas no cambian respecto de la línea base.

## 3. `buscar_biblioteca_v2` (Adenda §3)

`v2` conserva el mismo número de filas que la línea base en 30/30 consultas (las 0 filas de las consultas 4, 6, 10, 11 y 25 siguen en 0) y cambia de ids en 4 consultas: 12, 26, 28, 30. En 26, 28 y 30 entra una fila de JCA en el mismo rango que en `v3` (#6, #13, #19) y sale la #20 de la línea base. En la 12, con `hnsw.ef_search = 40`, `v2` muestra JCA 84 en #20 y no JCA 118; con `ef_search = 100` y `200` muestra JCA 118 en #16, igual que `v3`. Es la variación HNSW prevista en §3: se clasifica aparte, **no invalida** `v3` ni el Top-25 exacto. Las consultas 10, 11 y 25 siguen en 0 filas en `v2` con cualquier `ef_search` (comportamiento previo a la carga).

## 4. Alcance y salvedades

- **Alcance (Adenda §5):** valida, para esas 30 consultas, composición y orden del Top-20 de `v3` y del Top-25 exacto, conteo, integridad de lo preexistente e inalterabilidad de `feature_flags`, `v2` y `v3`. No valida calidad jurídica, la ruta completa de la aplicación (fusión, rerank, clasificador `PRIMARY`/`CONTEXT`) ni R4 (aún no desplegada; decisión del CLO en Adenda §1).
- **Ejecución local:** los pasos 0–3 los ejecutó el CLO; la bitácora (`EJECUCION_PASOS_0_A_3_OLA18.md`) transcribe su salida reportada y no hay volcado crudo de su consola. La carga se corrobora de forma independiente por las verificaciones de solo lectura.
- **Consultas testigo:** la batería usa el embedding almacenado por id, que antes de la carga se verificó byte a byte contra `VECTORES_30_CONSULTAS_OLA18.json` (30/30); la carga no modifica filas preexistentes (huellas idénticas), por lo que siguen siendo los mismos vectores.
- **Incidencia de verificación:** un primer intento de la verificación de integridad agotó el tiempo del cliente y se repartió en sesiones más livianas (documentado); sin efecto sobre el resultado. Un primer intento de la extensión `ef_search` tuvo un error de sintaxis y no ejecutó nada.
- **Tabla del paso 0** `biblioteca_vectores_ola18_jca_1987_01_backup`: existe con 0 filas (inocua); el respaldo real es C9, que se conserva.
- **Pendiente fuera del alcance:** permisos preexistentes `TRUNCATE`/`TRIGGER`/`REFERENCES`/`MAINTAIN` de `anon` y `authenticated` sobre `biblioteca_vectores` (PR de seguridad independiente, Nota Aclaratoria §5); `rolcanlogin = true` de `auditor_devops_ro`.
- **Reversión:** no se necesita. Cualquier vía (Nota Aclaratoria §4) exige orden literal separada del CLO.

## 5. Huellas SHA-256 (calculadas desde disco al emitir)

| Archivo | SHA-256 |
|---|---|
| `CRITERIO_EVALUACION_OLA18.md` | `66b37667639415701be26fbe59ce9d282a6ce1ad61ccfdf538a838a431aa9032` |
| `ADENDA_CRITERIO_EVALUACION_OLA18.md` | `b018fd185c69ef72d670dc14b3ab2b523a9071dd6209c31018d28962ba7c1839` |
| `NOTA_ACLARATORIA_PRECARGA_OLA18.md` | `5fba4dd7992ebc904f499c89e5dcdbfc91b4bc84a01ac351d5a5bddaa183e284` |
| `PRECHEQUEO_Y_BATERIA_30_ANTES_PROD_OLA18.json` | `dd7cd830787e25577626cb0350a08401c0ae6c4952844258889a1766a06ef21e` |
| `TOP25_EXACTO_PRECARGA_OLA18.json` | `b07d3269abd080719aaab68a5469bbce7f9d36d01c22df2253bdb82c9080805d` |
| `VECTORES_30_CONSULTAS_OLA18.json` | `31f208869ce0a4dfb1e5eca1676b7c64846e8dd80eb431490e3a5e6f06aa6329` |
| `RESPALDO_C9_OLA18.md` | `2b1ad2eb8ce2787c1e9dd0a375a0974cbcebee7e1849a2d2685096c94e0eb8f8` |
| `PRECHEQUEO_MINUTO_EJECUCION_OLA18.sql` | `e11b2cc335f634584e22c85adcb31105f78fa45e25467e58d7049ded7c4a1e38` |
| `PRECHEQUEO_MINUTO_EJECUCION_OLA18_CRUDA.txt` | `d9e3dfa61dea88d5e171629370d80095dec26c079f9941725d92cb3be02c6649` |
| `PRECHEQUEO_MINUTO_EJECUCION_OLA18.md` | `c2125aaf6c6c91369d920c2d8644f50dd85a6db534cb072db7fa900ddf482907` |
| `EJECUCION_PASOS_0_A_3_OLA18.md` | `c91e5bc84d7a70aed94e50b796d790547857701527c1572742eb79f965624646` |
| `VERIFICACION_POSTCARGA_INTEGRIDAD_OLA18.sql` | `36f11452171412d8d8ae416d9f9271e8c450b3d745f11e5bcb0e41ba965a3693` |
| `VERIFICACION_POSTCARGA_INTEGRIDAD_OLA18_CRUDA.txt` | `e3641d79a71cf62f728ddf941c59f2b24adea17ce1cad64971d4d8bab64a1aa7` |
| `VERIFICACION_POSTCARGA_INTEGRIDAD_OLA18.md` | `a04beec0aa7dd8c55d023776665849768ae033ba3935d4d5140704e5df12f50c` |
| `BATERIA_30_DESPUES_PROD_OLA18.sql` | `3143bfbece390b649abde4b89582679f66b06d86120d236487e1b465173c5ce8` |
| `BATERIA_30_DESPUES_PROD_OLA18_CRUDA.txt` | `5563206535ddc2512871b835c5c11ae1557ac0d06f768bc161d51dfd613e0f98` |
| `BATERIA_30_DESPUES_PROD_OLA18.json` | `6013d5f8752031c840507e288394b2dda934d5df27f05d1bcd20a23c46296630` |
| `BATERIA_30_DESPUES_PROD_OLA18.md` | `15548ac0b10d50f5d9f2ce6c343f18eb398b4608ad8306a58d61ee2a869c1b09` |
| `TOP25_EXACTO_POSTCARGA_OLA18.sql` | `5427252e5320c75ceae7b16462bc0b9d36faaba860e2f6d6c9be6c6c3ce6d1d8` |
| `TOP25_EXACTO_POSTCARGA_OLA18_CRUDA.txt` | `bc9055b68075eac181e93053d24c02e88c382dab00d3a812b0a6064f1841354e` |
| `TOP25_EXACTO_POSTCARGA_OLA18.json` | `429b1c339529f4efb596490dc186f7276f4a97ad4357107c087f9d5df38c7fda` |
| `TOP25_EXACTO_POSTCARGA_OLA18.md` | `252f54f985d725fea1e65a2e906414553ee05c37edf8ea5da63e268fd1f809a4` |

La huella de este dictamen se informa fuera de él.
