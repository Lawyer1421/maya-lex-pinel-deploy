# Diagnóstico D1 de fuentes · candidatas a OLA 18 · 2026-12-08

**Alcance:** inspección local de solo lectura de dos PDF. Sin escrituras en bases de datos, sin cambios en el código. Las copias de trabajo están en una carpeta temporal y no se versionan; este documento y el CSV de numeración son lo único que se añade al repositorio. Las cifras de producción son de una consulta `SELECT` agregada (ver [inventario real](../../INVENTARIO_REAL_2026-12-08.md)).

**Conclusión corta:** entra primero la **Ley de la Jurisdicción de lo Contencioso Administrativo (D.189-87)** como OLA 18. La **Ley de Conciliación y Arbitraje (D.161-2000)** no debe entrar en el mismo lote con la copia actual: su archivo no trae impresa la numeración de 81 de sus 95 artículos. Se propone dejarla como OLA 19, condicionada a conseguir un testigo con numeración impresa.

## 1. Fuentes

| | Contencioso Administrativo | Conciliación y Arbitraje |
|---|---|---|
| Archivo | `LEY DE JURISDICCIÓN DE LO CONTENCIOSO Y ADMINISTRATIVO.pdf` | `LEY DE ARBITRAJE Y CONCILIACION-repaired.pdf` |
| SHA-256 | `10ab9ac8310b8db9a4e71cdf488071ac297d155f13c981515dd76ba13cfd1379` | `c5996212f17f4db2d560df81b3fc9f3bc559d376a2eaaafe84c8b0708c275552` |
| Tamaño / páginas | 389,190 bytes · 33 págs. | 82,442 bytes · 22 págs. |
| Origen técnico | Word → PostScript → Ghostscript 7.05, 12-may-2003; membrete «Corte Suprema de Justicia» | Título de metadatos: «OEA :: SAJ :: DDI :: Arbitraje Comercial Internacional: Ejecutoriedad de Laudos»; creado con PScript5 y regenerado con iLovePDF el 23-feb-2026 (el «repaired») |
| Capa de texto | Nativa en las 33 páginas (1,040 a 2,156 caracteres por página); sin imágenes de contenido | Nativa en las 22 páginas; sin imágenes; fuente Courier (transcripción mecanografiada) |
| Instrumento real | **Decreto No. 189-87**, 20-nov-1987; vigencia el 1-jul-1988 (art. 136) | **«Ley de Conciliación y Arbitraje (Decreto 161-2000)»**; aprobada el 17-oct-2000, sancionada el 29-dic-2000; vigencia 20 días tras su publicación |
| Testigo oficial | **No.** Copia de la Corte Suprema (2003). **Corregido 2026-12-08:** la nota al pie del art. 136, dibujada sin capa de texto, dice «La Gaceta número 25416 de fecha 31 de diciembre de 1987» (ver [informe de cotejo](REPORTE_COTEJO_D1_JCA_OLA18.md)); sin firmas | **No.** Sin número de La Gaceta; transcripción mecanografiada con metadatos de la OEA, no la edición oficial |
| Nombre | Coincide con el inventario | El inventario dice «Ley de **Arbitraje y Conciliación**»; el texto se titula «**Conciliación y Arbitraje**» |

## 2. Integridad estructural y completitud de artículos

### 2.1 Contencioso Administrativo: completa y consecutiva
- **136 artículos** con marcador `Artículo N.`, del 1 al 136, **sin faltantes, sin duplicados y en orden**.
- Hay 139 coincidencias a inicio de línea; tres (las líneas del art. 56 → «Artículo 17», del art. 58 → «Artículo 46» y la repetición «Artículo 106») son **remisiones internas** que el texto parte en dos líneas, no artículos nuevos. Descartadas.
- 5 títulos (Primero a Quinto). Caracteres de reemplazo (U+FFFD): 0. Ninguna página vacía.
- **Falta el cierre oficial**: tras «a los veinte días del mes de Noviembre de mil novecientos ochenta y siete» no hay firmas. *Corrección 2026-12-08:* la nota «¹» sí existe en la imagen de la página 33 («La Gaceta número 25416 de fecha 31 de diciembre de 1987»); no estaba en la capa de texto.
- **Sin anotaciones de reforma**, aunque la copia es de 2003. El art. 4(a) de la copia es el original; el art. 95 de la ley de arbitraje (§2.2) lo **reforma** en 2000 («…o las cuestiones arbitrales a la que se haya sometido el estado»). Es decir, **la copia de 2003 no incorpora una reforma conocida de 2000**. Se necesita un barrido de reformas posteriores (análogo a la reserva R2-RRGM de la OLA 16) antes de clasificar vigencia.
- El art. 134 declara supletorios el **Código de Procedimientos Civiles** y la Ley de Organización y Atribuciones de los Tribunales; la relación con el vigente CPC (D.211-2006, ya en producción) y la LPA (OLA 13) requiere dictamen del CLO.

### 2.2 Conciliación y Arbitraje: texto íntegro, **numeración no impresa**
- Marcadores `ARTICULO N-` solo en **14** artículos (1, 6, 12, 26, 37, 42, 52, 66, 72, 78, 81, 84, 94 y 95); el art. 95 contiene además dos citas de artículos reformados de otras leyes (art. 4 de la Ley Contencioso Administrativa y art. 21 de la Ley de Representantes) que no son artículos de esta ley.
- Entre un marcador y el siguiente, los demás artículos aparecen **solo con su epígrafe en mayúsculas** («SANCION POR LA INASISTENCIA A LA AUDIENCIA. …»), sin número.
- **Prueba de recuperabilidad:** contando epígrafes entre marcadores, el número de epígrafes coincide exactamente con los números faltantes en 11 de los 13 intervalos. Resultado: 14 impresos, **59 inferibles por posición** y **22 números sin asignación segura** (arts. **53–65**: 12 epígrafes para 13 números; arts. **85–93**: 8 epígrafes para 9 números; en ambos falta un epígrafe, y en 85–93 el epígrafe «RECONOCIMIENTO Y EJECUCIÓN DEL LAUDO» aparece dos veces). Detalle en [`arbitraje_numeracion_D161-2000.csv`](arbitraje_numeracion_D161-2000.csv) (`5308e8f7…`).
- **Cierre:** el art. 95 trae las reformas a otras leyes y le siguen una sección «DEROGATORIAS» (4 numerales) y la cláusula de vigencia, sin numeración de artículo. La copia sí conserva el decreto de sanción (29-dic-2000) y las firmas.
- **Errores de transcripción** (la copia es una versión mecanografiada, no una edición oficial): «verdaderas mente», «actual mente», «individua» (por «individual»), «Procesa Civil», «CONTENCIOS ADMINISTRATIVO», «LETIGIO», «DISTRIBUIDORE», «podrá determinar» (art. 52). No hay caracteres de reemplazo.
- **Contenido con efecto sobre lo ya cargado:** la derogatoria 3 deroga «el Título IX… Artículos 116 al 119» de la LOAT, que hoy están **vigentes** en producción (`OLA12_LOAT_2007_01`); la derogatoria 1 deroga los arts. 2019 y 2020 del Código Civil, que ya figuran derogados (OLA 4); la 2 afecta al Código de Procedimientos Civiles antiguo (no cargado). El art. 95 reforma además el art. 4(a) de la Ley Contencioso Administrativa.

## 3. Comparación y decisión

| Criterio | Contencioso | Arbitraje |
|---|---|---|
| Artículos verificables contra el texto | **136 de 136** | **14 de 95** impresos; 59 inferidos; 22 sin asignar |
| Riesgo de numeración errónea (cita de `art. N`) | Bajo | **Alto**: la aplicación resuelve por número |
| Testigo oficial | No | No |
| Errores de transcripción | No detectados en la inspección estructural (falta cotejo línea por línea) | Sí, varios |
| Reformas posteriores | Una conocida (art. 4(a), D.161-2000) sin incorporar | Sin barrido |
| Dependencia | Su art. 4(a) lo reforma la otra ley | Su art. 95 reforma la otra ley |

**Recomendación al CLO:**
1. **OLA 18 = Contencioso Administrativo (D.189-87), 136 artículos**, con las reservas «sin testigo oficial» y «reformas posteriores no barridas». Trabajo previo: cotejo línea por línea del texto (la lección de la OLA 16 es que un testigo único exige proofreading completo) y consulta de reformas.
2. **OLA 19 = Conciliación y Arbitraje (D.161-2000)**, condicionada a conseguir un **testigo con numeración impresa**: La Gaceta que publicó el D.161-2000 (posterior al 29-dic-2000; el número no consta en la copia) o una edición del CEDIJ. Esa misma Gaceta resolvería el texto del art. 4(a) de la Ley Contencioso Administrativa.
3. **No un lote conjunto** con la copia actual de Arbitraje: cargar 95 artículos con numeración inferida (22 sin asignar) produciría citas por número no verificables. Si el CLO decide cargarlo con la copia actual, debe quedar como decisión expresa de «numeración inferida por posición» y los 22 números sin asignar quedarían fuera hasta tener el testigo.
4. Hallazgo colateral (LOAT 116–119) y candidatos a corrección: se tratan **al incorporar la OLA 19**, con la Gaceta a la vista; hoy no se corrige nada.

## 4. Siguiente paso (D1) si el CLO confirma el orden

1. Extraer los 136 artículos del Contencioso y producir el texto preliminar y su huella.
2. Cotejo línea por línea contra el PDF y registro de incidencias (formato de la OLA 17).
3. Pedir al CLO el testigo de La Gaceta para Arbitraje y, si existe, para el Contencioso.

Sin escrituras en ninguna base de datos; nada se ha cargado ni se cargará sin expediente firmado y autorización.
