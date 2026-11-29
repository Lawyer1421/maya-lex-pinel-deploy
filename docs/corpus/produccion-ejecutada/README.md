# SQL ejecutado en producción (`thgrhueckkjdutjvcufp`)

Copias byte a byte (UTF-8, LF) de los archivos SQL que se corrieron en producción. Sirven para que el repositorio refleje la base real. Este directorio es **evidencia**: no se vuelve a ejecutar. Los ejecutores y las reversiones 99, que no se corrieron, siguen en los paquetes `out/`, que no se versionan.

Verificación al copiar (2026-11-25): cada huella coincide con la del manifiesto que el ejecutor seguro comprobó antes de correr el archivo, y con la que cita el pliego firmado. En la promoción del 2026-11-21, coincide con el inventario de promoción.

`.gitattributes` fija LF: sin él, `core.autocrlf=true` cambiaría las huellas al hacer checkout en Windows.

## 1. Promoción V5 del 2026-11-21 (A03, A04 y piloto D.284-2013)

Pliego: [`STAGING_V4_INVENTARIO_Y_PROMOCION_V5_PARA_FIRMA.md`](../STAGING_V4_INVENTARIO_Y_PROMOCION_V5_PARA_FIRMA.md) §6 y §7.

**Qué consta y qué no:**
- **Constan** `00a_migracion_esquema_prod.sql`, `00_precheck_y_respaldo_prod.sql` y `03_activacion_y_verificacion_v5_prod.sql`. Ambas vías los usan. Evidencia en la base:
  - **`00a`:** el md5 del cuerpo de `resolver_articulo_exacto` (`ec9a0d25…`) y de `buscar_biblioteca_v3` (`96e6ad99…`) coincide exactamente con los de 00a pegados con CRLF. No coincide con `supabase/migrations/20261107010000_*` ni con `20261115000000_*`, así que esas dos RPC de producción **no** corresponden a las migraciones del repositorio.
  - **`00`:** existe `biblioteca_vectores_v5_20261121_backup`.
  - **`03`:** hay 360 filas V5 activas.
- **Vía de carga:** el 2026-11-24 se usó `ligeros/`, según confirmó el CLO el 2026-11-25, y la base lo corrobora. Las 8 transacciones de ese día coinciden una a una, en cantidad de filas nuevas y en ids, con `ligeros/01_datos_01` a `08`.
- **Archivo completo del 2026-11-21:** de él solo se confirmó `01_promocion_v5_datos.sql`, en una transacción: las 150 filas de A03, arts. 1 a 145 con sus bis, el 2026-11-21 a las 20:05:28 UTC.
- **Sin rastro en la base:** `01_promocion_v5_datos_parte_2/3` no insertaron nada; sus filas entraron con los `ligeros/` del 2026-11-24. De `02_promocion_v5_emb_*` la base no permite saber si se corrieron. Ambos se conservan porque los cita el inventario de promoción.
- **Embeddings:** que se cargaron con `ligeros/02_emb_*` es lo que reporta el CLO. La base no guarda la hora de los UPDATE de `embedding`.
- **Discrepancia «81» frente a 150:** está aclarada en la nota de la §3 del [acta de cierre](../ACTA_CIERRE_OLAS_V5_2026-11-25.md).

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `2026-11-21-promocion-v5/00_precheck_y_respaldo_prod.sql` | 63,746 | `98a39604ccea8d748ae9bc927986f8e410cbb26b4883fc3966bd894cc6493de4` |
| `2026-11-21-promocion-v5/00a_migracion_esquema_prod.sql` | 6,822 | `ed42bba5cff34d092bc6dbc3a4d848b72d0163b7c96d3fd3ffaa30a47f5d0c63` |
| `2026-11-21-promocion-v5/01_promocion_v5_datos.sql` | 302,720 | `1c6d124e7238f579cf0ac8a8362df8182606c92e707ca9a73e36cfe8dac4acf8` |
| `2026-11-21-promocion-v5/01_promocion_v5_datos_parte_2.sql` | 368,847 | `c88d0667b72037e0544ac0c8214bb3cc262ad7447a588ce94887270f80bb4753` |
| `2026-11-21-promocion-v5/01_promocion_v5_datos_parte_3.sql` | 360,777 | `6fb823349f62f6857b63958883febe2611dbb476748a31ba2631de8d7e260c4e` |
| `2026-11-21-promocion-v5/02_promocion_v5_emb_01.sql` | 403,451 | `cae69bfcd469a58926328c6166e8d04902fd404fa5cfdec6d7bdcc94226acd8b` |
| `2026-11-21-promocion-v5/02_promocion_v5_emb_02.sql` | 403,608 | `b85374ea125245d492c6913e9ee728d484850e4446f97cd56568627da6a6d324` |
| `2026-11-21-promocion-v5/02_promocion_v5_emb_03.sql` | 403,683 | `017b1ffe8345b51962355b62feb2f8d666b42436e1626d62cb00794c2914da39` |
| `2026-11-21-promocion-v5/02_promocion_v5_emb_04.sql` | 228,707 | `72f724f95150711c950572fe9ac122485250766f6ebdd8d9e1369b551badde7d` |
| `2026-11-21-promocion-v5/03_activacion_y_verificacion_v5_prod.sql` | 19,371 | `bb20c8ca06514bee065ec6acbdd558552655297d53819c0d3c1f087a24ccddfd` |
| `2026-11-21-promocion-v5/ligeros/01_datos_01.sql` | 128,016 | `817a70ccc81e5dcc2d277560dc1086c0853be066c4c3d31c12720d891e627c15` |
| `2026-11-21-promocion-v5/ligeros/01_datos_02.sql` | 127,098 | `d672ecf8975988ab359e1262e1487b89bf7b51dbb2059fcd3f65f3dfdf34b1b2` |
| `2026-11-21-promocion-v5/ligeros/01_datos_03.sql` | 126,960 | `d22e9bf484ba7c2cd0b9cb574a24f32170a6cc921ac5b852a0c50d298b421171` |
| `2026-11-21-promocion-v5/ligeros/01_datos_04.sql` | 126,923 | `21fa166725ba912ef9979b2eaec08460b44307898470c5719f615e02de3ae141` |
| `2026-11-21-promocion-v5/ligeros/01_datos_05.sql` | 126,392 | `c05e4a05f2b9abd3f20b199124f01cfcf5c9ea5172ec983c31166e31a77ff990` |
| `2026-11-21-promocion-v5/ligeros/01_datos_06.sql` | 125,425 | `20794391143c806371c6ec9b08a9c1419af75a25e123e2468e1ccb4a1311c49f` |
| `2026-11-21-promocion-v5/ligeros/01_datos_07.sql` | 124,447 | `11c5f81c7b5eb7dd79bf3bf4540c433222b9b1767073e882d6d53747d8ef2a9b` |
| `2026-11-21-promocion-v5/ligeros/01_datos_08.sql` | 123,777 | `2d1a0ac78f5c1ee4dcfdc2988afdae790f06c1e32e2d2fdbba6b5e6d9d095d72` |
| `2026-11-21-promocion-v5/ligeros/02_emb_01.sql` | 144,901 | `6cf79312fc4273d03766b11563b29d5a27fdc2b8b5beecf5ae7a5181a2c8b494` |
| `2026-11-21-promocion-v5/ligeros/02_emb_02.sql` | 144,857 | `e005a3cbbde7f06b98e6b91b8b11bd2706b87e6f437b8298769b1035aaf3ec38` |
| `2026-11-21-promocion-v5/ligeros/02_emb_03.sql` | 144,890 | `eb6519578512d0e3b5df4b46018afe8104e293e48efce8e11c365b21c4535324` |
| `2026-11-21-promocion-v5/ligeros/02_emb_04.sql` | 144,866 | `4e42babf599c12778657c1d2594bb2465b27674f90378ad81442250f26f1bb6e` |
| `2026-11-21-promocion-v5/ligeros/02_emb_05.sql` | 144,876 | `2e2502d21b8ff0afd93a2d0d361dcc7b3ab21067c5d817bc1b10123157f8184a` |
| `2026-11-21-promocion-v5/ligeros/02_emb_06.sql` | 144,898 | `a5c242d7f7dbd56fc95de05aa6e07fc54ba8a80ae57f9f4751b7df586ef7c6b7` |
| `2026-11-21-promocion-v5/ligeros/02_emb_07.sql` | 144,851 | `1fd282d6048042e5280c18c61469b15bad62d90ef43d022307e0bba1a95cc9fd` |
| `2026-11-21-promocion-v5/ligeros/02_emb_08.sql` | 144,889 | `2cc09404dfbd0eabb6fcb61ab74af1f725a860c9e35bc50f09c3e5eed0864c40` |
| `2026-11-21-promocion-v5/ligeros/02_emb_09.sql` | 144,820 | `b2cff71dfae84da55baf56a82b33666838b8b3988070d24cd1755036b78f7659` |
| `2026-11-21-promocion-v5/ligeros/02_emb_10.sql` | 145,029 | `2df9b188c5341b05372e21805204d3981dd0bfef165875257bb273b947a55956` |

## 2. Olas V5 (pasos 00 a 03 de cada paquete)

Cada ola se corrió con su `ejecutar_prod.ps1`, a través de `scripts/olas/ejecutar-sql.ts`. Antes de conectar, el ejecutor comprueba el project ref, la huella de cada SQL y la firma en la línea **Estado** del pliego.


### OLA 1 · Código Procesal Penal · `OLA1_CPP_2024_01`

Pliego: [`EXPEDIENTE_AUDITORIA_CPP_OLA1.md`](../staging/2026-11-24-hn-cpp-ola1/EXPEDIENTE_AUDITORIA_CPP_OLA1.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola1-cpp/00_precheck_y_respaldo_prod.sql` | 1,665 | `5fcab209c3611a996c7d27b0ca2d2837a105194c1ea99a936a106206987752e5` |
| `ola1-cpp/01_datos_prod.sql` | 1,125,907 | `8f2dbdc5a9aa0b0854d8a35ccc2a6f5c1d4977288079c0adcedfff9c29e839b2` |
| `ola1-cpp/02_embeddings_prod.sql` | 1,872,394 | `24f73be41461a75b5d6055707a25517e891c9336564a698849486a7a63b6051f` |
| `ola1-cpp/03_activacion_v5_prod.sql` | 28,559 | `c78ee730f85a5ea776f2045381168231dcf294edca64ef84f764b4a4f6b4eb11` |

### OLA 2 · Código Penal · `OLA2_CP_2017_01`

Pliego: [`EXPEDIENTE_AUDITORIA_CP_OLA2.md`](../staging/2026-11-24-hn-cp-ola2/EXPEDIENTE_AUDITORIA_CP_OLA2.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola2-cp/00_precheck_y_respaldo_prod.sql` | 1,609 | `0a9de324b303c0a4850f371c216f818146d11d47a5d06eb462e0e78fe99865da` |
| `ola2-cp/01_datos_prod.sql` | 1,684,532 | `7ebc9749d03bd413d547ecfc94ecc912bb9d1deb8c827702672609d273790900` |
| `ola2-cp/02_embeddings_prod.sql` | 2,481,719 | `6699bd8f73ed19141a24b410e353c1043026e70f6560609163e0d356bfe328be` |
| `ola2-cp/03_activacion_v5_prod.sql` | 31,162 | `c46f4e53ced798b4c180189116f2c57741a8af96cd5911bb8583f5175d7325c2` |

### OLA 3 · Constitución · `OLA3_CON_2021_01`

Pliego: [`EXPEDIENTE_AUDITORIA_CON_OLA3.md`](../staging/2026-11-24-hn-con-ola3/EXPEDIENTE_AUDITORIA_CON_OLA3.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola3-con/00_precheck_y_respaldo_prod.sql` | 1,574 | `06f5002cb6d8d0f95945c90b77ba9808421fcc280869e3deab355e881cce69ba` |
| `ola3-con/01_datos_prod.sql` | 731,446 | `88f88a9286ad847f30ef1cadeaa8de5a1cf3f5829618cc8539522e4626d5be0b` |
| `ola3-con/02_embeddings_prod.sql` | 1,485,962 | `8fd34e8d8a81532ebfaa1bdeeb3031b73fc398a56985fa9e910193c68e7348bc` |
| `ola3-con/03_activacion_v5_prod.sql` | 26,305 | `b738c4c3e74b8aea108a9b17f4e5ceb9507f8dd9d78ff650f7c57131408d1337` |

### OLA 4 · Código Civil · `OLA4_CC_2014_01`

Pliego: [`EXPEDIENTE_AUDITORIA_CC_OLA4.md`](../staging/2026-11-24-hn-cc-ola4/EXPEDIENTE_AUDITORIA_CC_OLA4.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola4-cc/00_precheck_y_respaldo_prod.sql` | 1,623 | `a3a7f3ae99d448bfbac89d4a5454959426315e57e4712a9c156018d68cf94399` |
| `ola4-cc/01_datos_prod.sql` | 6,060,392 | `edc5b9008e3683277be1938b6a392fa49d37bf7e118c59da0b586677a70b2ff9` |
| `ola4-cc/02_embeddings_prod.sql` | 9,220,325 | `fdf68e370cabb97dc83db6a2bafe4766c36b7f06a4628cd2aced72b3ba1fb930` |
| `ola4-cc/03_activacion_v5_prod.sql` | 96,811 | `5bcbc8dbfcadc24921c2919679fbb997e3463630ea0270a996a158cdedf5d631` |

### OLA 5 · Código de Familia · `OLA5_CF_2023_01`

Pliego: [`EXPEDIENTE_AUDITORIA_CF_OLA5.md`](../staging/2026-11-24-hn-cf-ola5/EXPEDIENTE_AUDITORIA_CF_OLA5.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola5-cf/00_precheck_y_respaldo_prod.sql` | 1,623 | `7f721a71ed464a8552e9ccccd7bd5c221c42f1037aa6dfb244405a8a86a55ee0` |
| `ola5-cf/01_datos_prod.sql` | 677,300 | `19f857ac6ca4dcaa245763823b1f9426587ea5f2be8f1dd13d025482ab1b95a8` |
| `ola5-cf/02_embeddings_prod.sql` | 1,474,984 | `0d132b95894db24f5a93fb6d1460e5ba7eaf8b45d9a21e512ed3ebba2cc85115` |
| `ola5-cf/03_activacion_v5_prod.sql` | 24,772 | `def63d883613ccaf2e507e973efc0591d8e3c1e15410f1fced05843860a43f58` |

### OLA 6 · Código Procesal Civil · `OLA6_CPC_2024_01`

Pliego: [`EXPEDIENTE_AUDITORIA_CPC_OLA6.md`](../staging/2026-11-24-hn-cpc-ola6/EXPEDIENTE_AUDITORIA_CPC_OLA6.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola6-cpc/00_precheck_y_respaldo_prod.sql` | 1,861 | `fb2716e608062885a7a809ba2c94a9c7939ad3b3830188f8d01b2e4f753d3f60` |
| `ola6-cpc/01_datos_prod.sql` | 1,858,352 | `20aefc16643b6dd7af05d762590edb77e6bcc59b547db57ab2fabc487ff4130b` |
| `ola6-cpc/02_embeddings_prod.sql` | 3,635,380 | `dfda6e0c8b647ffda6286365c6c2606a05c56f7c2d7967a9f7838420fdc3654f` |
| `ola6-cpc/03_activacion_v5_prod.sql` | 48,605 | `81369d9043109aa07402141eeb4e80aff319270f216cafc0b39623964cd67533` |

### OLA 7 · Código del Trabajo · `OLA7_CT_2023_01`

Pliego: [`EXPEDIENTE_AUDITORIA_CT_OLA7.md`](../staging/2026-11-24-hn-ct-ola7/EXPEDIENTE_AUDITORIA_CT_OLA7.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola7-ct/00_precheck_y_respaldo_prod.sql` | 1,623 | `59439b98e68b70af6f8389251ae357c99cb0940dfdc6df4fad3e68467539ae09` |
| `ola7-ct/01_datos_prod.sql` | 1,612,384 | `9d09e5242c6249fb1845268b7360d9b333ec56b99cfccdeb67aabc8f338ba4e9` |
| `ola7-ct/02_embeddings_prod.sql` | 3,410,750 | `2d7e8847fd7780821f880f4b67310be0dbbab9a98d8858f6979cb9734e5ac8c2` |
| `ola7-ct/03_activacion_v5_prod.sql` | 41,674 | `505647ca43b83768e9a7bec740a84cb720a1d717dff415720bece74fbd842a55` |

### OLA 9 · Código Tributario · `OLA9_CTRIB_2024_01`

Pliego: [`EXPEDIENTE_AUDITORIA_CTRIB_OLA9.md`](../staging/2026-11-24-hn-ctrib-ola9/EXPEDIENTE_AUDITORIA_CTRIB_OLA9.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola9-ctrib/00_precheck_y_respaldo_prod.sql` | 1,569 | `ad916a7174ba4460929f2c07dbcd3f14e4a4c4e968c65ac7c3d3943ca74b6e02` |
| `ola9-ctrib/01_datos_prod.sql` | 582,090 | `7d0c653bcdf90991a7b12673ac7fd963b58f7dee66a89c5dee6f3cb50c79c6e2` |
| `ola9-ctrib/02_embeddings_prod.sql` | 838,995 | `c0d35972416fa978ab7dfe817de127631d42b7862abec3d04f3be88a4a986134` |
| `ola9-ctrib/03_activacion_v5_prod.sql` | 16,278 | `eb2ab87642a9d02f046ede2ca9e856b22bc6233523e6c86198be9c2da3d424ea` |

### OLA 10 · Código del Notariado · `OLA10_NOT_2006_01`

Pliego: [`EXPEDIENTE_AUDITORIA_NOT_OLA10.md`](../staging/2026-11-24-hn-not-ola10/EXPEDIENTE_AUDITORIA_NOT_OLA10.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola10-not/00_precheck_y_respaldo_prod.sql` | 1,561 | `26a22ce489b69183a13dfd84450ec70bc533562a141f3e03eb3737b544c1fbd3` |
| `ola10-not/01_datos_prod.sql` | 168,439 | `c8aa74fa1df6e7e25479f7f9d84356cc5d00a27ac26c6c056a957ba47f6fc57f` |
| `ola10-not/02_embeddings_prod.sql` | 366,460 | `0b92cac06d58eca96adef2a76ffbb2de31d39397a323636c8b5c895976b3c1fa` |
| `ola10-not/03_activacion_v5_prod.sql` | 10,252 | `c0c0db6f369809be2cb76b95e5db0788b97ebec0149a78fed7d0e02bbf8bdc4e` |

### OLA 11 · Ley Especial de Adopciones · `OLA11_ADOP_2019_01`

Pliego: [`EXPEDIENTE_AUDITORIA_ADOP_OLA11.md`](../staging/2026-11-24-hn-adop-ola11/EXPEDIENTE_AUDITORIA_ADOP_OLA11.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola11-adop/00_precheck_y_respaldo_prod.sql` | 1,559 | `d19695d2b69693b7673900744a83f2a216ad4824c3c9c7afa021a5e55ea1205f` |
| `ola11-adop/01_datos_prod.sql` | 152,840 | `d00d1fd4c3b8ed03c7eb3fec3bf84e401aeb3ff01bf91631a0a1af0d705a1314` |
| `ola11-adop/02_embeddings_prod.sql` | 250,163 | `2b8497df29f25d2658870f006a75008432d0bef144ab9aa1443f85af885e9282` |
| `ola11-adop/03_activacion_v5_prod.sql` | 6,998 | `1a613f7bd6ca55eb695d15bb8c3fb5685c65b639e4a98c534496d592a8a7b4fb` |

### OLA 12 · Ley sobre Justicia Constitucional · `OLA12_LJC_2007_01`

Pliego: [`EXPEDIENTE_AUDITORIA_LJC_OLA12.md`](../staging/2026-11-24-hn-ljc-ola12/EXPEDIENTE_AUDITORIA_LJC_OLA12.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola12-ljc/00_precheck_y_respaldo_prod.sql` | 1,695 | `12703cf334d3aaef299f951ab85384b679bc1e7e253a33222099835043ac36c8` |
| `ola12-ljc/01_datos_prod.sql` | 229,492 | `408e511edea805dcf38d1237b81462909b99df6e82d670b0a99b7f50e2b50c04` |
| `ola12-ljc/02_embeddings_prod.sql` | 485,297 | `0c6a1661b20c1da87f78f82c273015d6ecf9d39e557093ddca48e11575811d12` |
| `ola12-ljc/03_activacion_v5_prod.sql` | 10,999 | `ec880fd71cda1d66f4c39ab6767cf725c8e08959d154faeea71ce18ee4c2f1a5` |

### OLA 12 · Ley de Organización y Atribuciones de los Tribunales · `OLA12_LOAT_2007_01`

Pliego: [`EXPEDIENTE_AUDITORIA_LOAT_OLA12.md`](../staging/2026-11-24-hn-loat-ola12/EXPEDIENTE_AUDITORIA_LOAT_OLA12.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola12-loat/00_precheck_y_respaldo_prod.sql` | 1,310 | `14516a5cc199b1acfbdf73daa7252efb1baf530c601b4b7910d25e46e2773f53` |
| `ola12-loat/01_datos_prod.sql` | 516,598 | `78400a2bbf68438d10320b9e890f3f6c2aa239e0b676e34d34737531020bebf1` |
| `ola12-loat/02_embeddings_prod.sql` | 1,032,365 | `f92eff51964746e9caa9905152921dad294825c57511c8cd22dd5e152825729a` |
| `ola12-loat/03_activacion_v5_prod.sql` | 21,629 | `0dc02c071c3ce836ebe17dd797638d61cf2aa981da1a98b57d69c9923b028d81` |

### OLA 12 · Ley de Propiedad · `OLA12_LP_2007_01`

Pliego: [`EXPEDIENTE_AUDITORIA_LP_OLA12.md`](../staging/2026-11-24-hn-lp-ola12/EXPEDIENTE_AUDITORIA_LP_OLA12.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola12-lp/00_precheck_y_respaldo_prod.sql` | 1,254 | `7e42729b8f6af5de7185c417cda9abf38ef8f5e2d3bab5f53d4a8eb7002b7357` |
| `ola12-lp/01_datos_prod.sql` | 247,088 | `f2bb547b9884d667f305859477829b85050f479d67f45ae0514fb5e929e9d527` |
| `ola12-lp/02_embeddings_prod.sql` | 553,308 | `f92e6ebc95b604a9059fbbb76494e3308d8e13281cce4b7e67b3b8329fc3ed3b` |
| `ola12-lp/03_activacion_v5_prod.sql` | 10,853 | `bcd8fe62e1650d77d7f7ed3311224e39f2b3e86b5f7e9cc538fbabc9689d8354` |

### OLA 12 · Ley Especial contra el Lavado de Activos · `OLA12_LA_2015_01`

Pliego: [`EXPEDIENTE_AUDITORIA_LA_OLA12.md`](../staging/2026-11-24-hn-la-ola12/EXPEDIENTE_AUDITORIA_LA_OLA12.md)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola12-la/00_precheck_y_respaldo_prod.sql` | 1,269 | `31ae9c2bc7db53b6daf41e7b065cd8f6b95b1bbf10875bd360ddb9c0268929bb` |
| `ola12-la/01_datos_prod.sql` | 227,834 | `c7e9f19e4f34e4b69388493bc2d5da30cde024eafc70c2030fb74fd438b723c4` |
| `ola12-la/02_embeddings_prod.sql` | 363,239 | `23d8f5b48d1a80df7d1c0bd35fe7aaec67ceb08d4338cf0daaad5299e47f4b5a` |
| `ola12-la/03_activacion_v5_prod.sql` | 7,699 | `91bbe381d44ab3ea974dd657d11372815fb6e9c5e074843b41e52e80d7073fab` |

### OLA 13 · Ley de Procedimiento Administrativo · `OLA13_LPA_2014_01`

Pliego: [`EXPEDIENTE_AUDITORIA_LPA_OLA13.md`](../fase2/2026-11-25-hn-lpa-ola13/EXPEDIENTE_AUDITORIA_LPA_OLA13.md) (cierre en producción en su §11)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola13-lpa/00_precheck_y_respaldo_prod.sql` | 1,507 | `15253ba1a76104fd99906255753189787bffb1a43c496166fc9d137532291e07` |
| `ola13-lpa/01_datos_prod.sql` | 277,704 | `ec7ff6e8a5b1805930559390a5f704f828742737c96b522e7ea306943b5a1903` |
| `ola13-lpa/02_embeddings_prod.sql` | 611,022 | `f0ba383a14532433a4ed3b3087f84faf9f8dad10e09c8c7f97005fddcad8d3a7` |
| `ola13-lpa/03_activacion_v5_prod.sql` | 13,928 | `863f9a1f0725fbedbdfb182e6662a3e58112d1775537c7cd41c6edb6df52bc37` |

### OLA 13 · Ley de Municipalidades · `OLA13_LMUN_2009_01`

Pliego: [`EXPEDIENTE_AUDITORIA_LMUN_OLA13.md`](../fase2/2026-11-25-hn-lmun-ola13/EXPEDIENTE_AUDITORIA_LMUN_OLA13.md) (cierre en producción en su §11)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola13-lmun/00_precheck_y_respaldo_prod.sql` | 1,477 | `2761d6092531654933840d2b1331e5ede14faf6406f2c52d2dd4a9ca4d83447e` |
| `ola13-lmun/01_datos_prod.sql` | 346,776 | `c09ce5a459bea8185a0a06730c84dc03963917239c27f22a44758b598e50c1b9` |
| `ola13-lmun/02_embeddings_prod.sql` | 632,730 | `f65a1cc0069db64e839eb21f1b2b0a996db3523a6b95190acff57cf01e51b4e4` |
| `ola13-lmun/03_activacion_v5_prod.sql` | 14,799 | `cc4d63233b1ff82577a7fd4b6da86ba053957370a94dc3bf7cdac099c5131694` |

### OLA 13 · Reglamento General de la Ley de Municipalidades · `OLA13_RLMUN_1993_01`

Pliego: [`EXPEDIENTE_AUDITORIA_RLMUN_OLA13.md`](../fase2/2026-11-26-hn-rlmun-ola13/EXPEDIENTE_AUDITORIA_RLMUN_OLA13.md) (cierre en producción en su §11)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola13-rlmun/00_precheck_y_respaldo_prod.sql` | 1,519 | `116449d9a65849f3079080b6475d0b4ae8648b7d478749551642ad52c6424e78` |
| `ola13-rlmun/01_datos_prod.sql` | 445,611 | `23330caef1173e010aaa35592d29e1944ea057e3014015e4b46b47106b856394` |
| `ola13-rlmun/02_embeddings_prod.sql` | 885,240 | `12e13e43b91ed2af80269af211a28b9869be0421a7ffa8de9ed46ef5bd93e571` |
| `ola13-rlmun/03_activacion_v5_prod.sql` | 16,891 | `5cbd08540748ddebe7e4b28eae11e02a135e8eef54e82cc43231e671956b3e33` |

**Copia (2026-11-26):** cada archivo se copió byte a byte desde su paquete `out/`. Su huella coincide con la de `manifiesto_paquete.json`, que el ejecutor seguro comprobó antes de correrlo, y con la que cita el pliego firmado. La sincronización de las RPC (R1, Fase II) corrió desde `supabase/migrations/20261125000000_sincronizar_rpc_prod.sql` (6,544 bytes, `9632b97cc90f7cf7df88c9fa716693083add95eedcf6c44a7bf2fa09399eb8b6`), ya versionado con esos mismos bytes; su dictamen es [`DICTAMEN_SYNC_RPC.md`](../fase2/rpc-sync/DICTAMEN_SYNC_RPC.md).

### OLA 14 · Ley General de la Administración Pública · `OLA14_LGAP_2014_01`

Pliego: [`EXPEDIENTE_AUDITORIA_LGAP_OLA14.md`](../fase2/2026-11-26-hn-lgap-ola14/EXPEDIENTE_AUDITORIA_LGAP_OLA14.md) (cierre en producción en su §11)

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola14-lgap/00_precheck_y_respaldo_prod.sql` | 1,522 | `25330f0043cde773805ccf8f16090b61f4eefb9432167fe0b535e743efaed00b` |
| `ola14-lgap/01_datos_prod.sql` | 308,669 | `15efce3344da131edc4de488f8890f4d57ef11f6d18f82ddf12f131b6a31a75f` |
| `ola14-lgap/02_embeddings_prod.sql` | 513,616 | `e9b8b26a72b622942774c7542c34e731609a95458b011b52c458ef37c23a4690` |
| `ola14-lgap/03_activacion_v5_prod.sql` | 15,831 | `6f404997a9a060bc6763419bbc224715b3e3a25bc202690d81b3c515b33c3e71` |

**Copia (2026-11-26):** byte a byte desde el paquete `out/ola14-lgap/`. Cada huella coincide con la de `manifiesto_paquete.json`, que el ejecutor seguro comprobó antes de correr el archivo, y con la que cita el pliego firmado (D1–D8).

### OLA 15 · Ley de Garantías Mobiliarias · `OLA15_LGM_2016_01`

Pliego: [`PLIEGO_D5_D8_LGM_OLA15.md`](../fase2/2026-11-27-hn-lgm-ola15/PLIEGO_D5_D8_LGM_OLA15.md) (auditoría en staging en su §9 y cierre en producción en su §10). Expediente D1–D4 y matriz: [`EXPEDIENTE_D1_D4_LGM_OLA15.md`](../fase2/2026-11-27-hn-lgm-ola15/EXPEDIENTE_D1_D4_LGM_OLA15.md).

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola15-lgm/00_precheck_y_respaldo_prod.sql` | 1,486 | `ba97a394f240d26689cabbfdf6103ea84c6090437219f13abb1325d4c3b00255` |
| `ola15-lgm/01_datos_prod.sql` | 247,336 | `a4ac03c0783448dc924e0c5cfe53369244c3eea59da822d3822943e51120567c` |
| `ola15-lgm/02_embeddings_prod.sql` | 340,622 | `22cd16bb9e4fe8d0ccbf70ba7ac07afbf7b87fc633e644de03e3e4546e72585f` |
| `ola15-lgm/03_activacion_v5_prod.sql` | 10,697 | `243f051d27191cf17ade63b95826999671605f8aab2824a57745bd53d27c7a78` |

**Copia (2026-11-28):** byte a byte (LF) desde el paquete `out/ola15-lgm/`. Cada huella coincide con la de `manifiesto_paquete.json` (`6b2b8fa66373c139b50338e7886acc1fa75bc861068f1b109f55370ce3bcb852`), que el ejecutor seguro comprobó antes de correr el archivo, y con la que cita el pliego firmado (D1–D8). Como en las demás olas, no se archivan los SQL de staging ni `99_reversion_prod.sql`: este último no se ejecutó y sigue sin autorizar. Los cuatro siguen en `out/ola15-lgm/`, con huellas verificadas contra el manifiesto el 2026-11-28.

**Sin credenciales:** el barrido de cadenas de conexión, contraseñas, claves y JWT solo halló «secretos comerciales», del texto del art. 5 de la ley.

### OLA 16 · Reglamento del Registro de Garantías Mobiliarias · `OLA16_RRGM_2020_01`

Pliego: [`PLIEGO_D5_D8_RRGM_OLA16.md`](../fase2/2026-11-28-hn-rrgm-ola16/PLIEGO_D5_D8_RRGM_OLA16.md) (auditoría en staging en su §9 y cierre en producción en su §10, el 2026-11-29; fusionado en `main` como `1f6d05e`, PR #191). Expediente D1–D4 y matriz: [`EXPEDIENTE_D1_D4_RRGM_OLA16.md`](../fase2/2026-11-28-hn-rrgm-ola16/EXPEDIENTE_D1_D4_RRGM_OLA16.md).

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| `ola16-rrgm/00_precheck_y_respaldo_prod.sql` | 1,543 | `896bbcf82c2654b4d3a16e4ae107f512f9c66817ec33bc0f139d0d5039965f26` |
| `ola16-rrgm/01_datos_prod.sql` | 135,092 | `96632c613770d5df8edc3c6e17eebf5f1e5c93d4a413ede27fded4bcbf2ab458` |
| `ola16-rrgm/02_embeddings_prod.sql` | 126,501 | `a037537d612cf92571bb371654e16028282ef1998afd387c84cff2090c050dbd` |
| `ola16-rrgm/03_activacion_v5_prod.sql` | 9,988 | `a4057567b143170f04b471a990f854bd7eaffb21f14d2acf1cd986ccf25fb553` |

**Copia (2026-11-29):** byte a byte (LF, 0 bytes CR) desde el paquete `out/ola16-rrgm/paquete/prod/`. Cada huella coincide con:
- la de `manifiesto_paquete.json` (`13e175f25bd9b777f28cffc12dac9d6327ae92bbcaec6d1b23906e2699eac015`), que el ejecutor seguro comprobó antes de correr el archivo;
- la que cita el pliego firmado (D1–D8; producción autorizada expresamente por el CLO tras la auditoría de staging).

Como en las demás olas, no se archivan los SQL de staging ni `99_reversion_prod.sql`, que no se ejecutó y sigue sin autorizar. Los cinco siguen en `out/ola16-rrgm/paquete/`, con huellas verificadas contra el manifiesto el 2026-11-29.

**Estado de producción tras el paso 03** (§10 del pliego): 92,413 filas, 13,181 visibles y 8,209 V5.

**Sin credenciales:** el barrido de cadenas de conexión, contraseñas, claves, tokens y JWT solo halló «Secretaría de Finanzas», del texto de las constancias del Acuerdo 001-2020.

## 3. Correcciones posteriores

| Archivo | Bytes | SHA-256 | Ejecución |
|---|---:|---|---|
| [`01_marcar_legacy_ola3_ola9_prod.sql`](../staging/2026-11-25-correccion-marca-legacy/01_marcar_legacy_ola3_ola9_prod.sql) | 2,144 | `853a78b72959f90debe6761662b8657aa1644edea7c44f49fe8e245380ed4dbe` | CLO, con su `ejecutar_prod.ps1` (dictamen C1 firmado). La base no registra la hora. |
| [`2026-11-25_blindaje_respaldos_prod.sql`](2026-11-25_blindaje_respaldos_prod.sql) | 1,071 | `a1603e85ccdad706919f2966aaac128dadeedb76ca9562b85dde5c3d81d9752a` | Claude Code, vía conector Supabase (`execute_sql`), por instrucción del CLO, el 2026-11-25. Se envió el bloque `BEGIN … COMMIT` de este archivo, sin las líneas de comentario del encabezado; la huella es la del archivo completo. |
