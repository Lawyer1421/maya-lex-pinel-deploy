# C.3.2 — Habilitar `flag_multi_jurisdiccion_v3` solo para la cuenta de prueba y verificar E2E el art. 45 de la Ley del Notariado · 2026-12-08 (rev. 2, ajustes del Auditor DevOps MEDIO-1 y MEDIO-2)

**Estado: DOCUMENTADO, NO EJECUTADO.** Este procedimiento no se ejecuta sin (1) la auditoría del Auditor DevOps de este documento, (2) que C.3.1 esté aplicada y verificada en producción en el momento de ejecutar, y (3) una autorización expresa del CLO que nombre el paso. Todo lo que aquí es escritura está marcado **[ESCRIBE]**.

**Contexto.** Hoy `flag_multi_jurisdiccion_v3` no tiene fila en `feature_flags` de producción, así que el flag está apagado para todos y todo el tráfico va por `buscar_biblioteca_v2` (ver `lib/flags.ts`: fila ausente = `false`). C.3.1 se aplicó en producción el 8-dic-2026 (evidencia: `docs/retrieval/aplicacion-v3-exitosa-2026-12-08/`): `buscar_biblioteca_v3` tiene `relaxed_order` y tope 10000 (p95 99,7 ms, 20/20 en las 30 consultas), pero nadie la usa hasta encender el flag. Esta prueba lo enciende para **una sola cuenta** y compara antes/después.

**Nota sobre la norma.** El caso se llama «art. 45 del Código del Notariado». En el corpus, el fragmento medido es `OLA10_NOT_2006_01:LEY_NOTARIADO:45` (Ley del Notariado, art. 45); el Auditor DevOps fijó la pregunta de la prueba (a) más abajo. El CLO confirma antes de ejecutar que ese es el artículo a verificar.

## Reglas operativas (obligatorias)

1. **Nunca se apaga el flag vaciando `allowed_emails`.** Con `enabled = true` y lista vacía, `lib/flags.ts` (línea `if (allowlist.length === 0) return true;`) activa v3 **para todos los usuarios**, porque `flag_multi_jurisdiccion_v3` no está en `FLAGS_LISTA_VACIA_CERRADA`. Para apagar solo se usa `DELETE` de la fila (reversión aprobada) o `UPDATE … SET enabled = false` (alternativa que conserva la fila apagada).
2. **El correo se escribe siempre normalizado**: `lower(trim(...))`. La comparación de `lib/flags.ts` normaliza el correo de la sesión pero **no** los de la lista (`allowlist.includes(normalizado)`), así que un correo con mayúsculas o espacios guardado en la lista nunca coincidiría.
3. **La lista nunca queda vacía ni con más de un correo** durante C.3.2; la verificación del propio SQL aborta si no hay exactamente un correo no vacío.
4. **Antes de cualquier apertura general o a más cuentas** se abrirá **un PR aparte** que: (a) añada `flag_multi_jurisdiccion_v3` a `FLAGS_LISTA_VACIA_CERRADA` en `lib/flags.ts` (así una fila `enabled = true` con lista vacía quedaría cerrada, no abierta a todos), y (b) actualice el comentario desactualizado de `flag_multi_jurisdiccion_v3` en `lib/flags.ts` («`buscar_biblioteca_v3` existe solo en staging: NO sembrar en producción…»), que ya no es cierto desde el 8-dic-2026 (v3 está en producción con C.3.1). Este documento no cambia `lib/flags.ts`; esa decisión es de ese PR, con su propia auditoría.
5. **El correo real no se escribe en este documento, en el repositorio, en logs ni en informes**; se sustituye `<correo_cuenta_prueba>` solo en el momento de ejecutar, en la terminal del CLO. En los informes: «cuenta de prueba».

## Precondiciones (todas deben cumplirse; si una falla, no se continúa)

1. C.3.1 aplicada en producción y verificada de nuevo en el momento: `md5(prosrc)` de v3 = `014170b079719e734134dee986f7b28b`, `proconfig` de v3 con `search_path=public, pg_temp`, `hnsw.iterative_scan=relaxed_order`, `hnsw.max_scan_tuples=10000`; `anon` sin EXECUTE; `buscar_biblioteca_v2` con md5 `ad99a36b…` y sin `proconfig`.
2. El despliegue de producción contiene el código que lee el flag (`app/api/chat/route.ts`, `semantic-retriever.ts`). Se verifica en el despliegue vigente, sin cambiar variables ni desplegar.
3. La **cuenta de prueba** está identificada por el CLO (correo en minúsculas). Se pasa por canal privado en el momento de la ejecución (regla operativa 5).
4. Autorización expresa del CLO para el paso [ESCRIBE] de la sección «Encender», con su texto literal.

## Paso 0 — Línea base ANTES (solo lectura)

Con el flag todavía sin fila:

a. **Lectura de estado** (solo agregados; sin `auth.users` ni `subscriptions`): `SELECT count(*) FROM public.feature_flags WHERE flag_name = 'flag_multi_jurisdiccion_v3';` → debe ser `0`. Si no es `0`, no se continúa (el `INSERT` fallaría por la clave primaria, a propósito).
b. **E2E ANTES** con la cuenta de prueba, desde la aplicación de producción, **las tres pruebas (a), (b) y (c) del protocolo E2E** (sección siguiente). Esta pasada usa v2 (flag apagado).
c. **Recuperación aislada ANTES (solo lectura, sin pasar por el chat):** `npx tsx scripts/retrieval/remedir-m-hnsw.ts --rpc --etiqueta antes --destino prod --ref thgrhueckkjdutjvcufp --autorizacion "<texto del CLO>"` (transacción `READ ONLY`, `ROLLBACK`). Deja v2 y v3 medidas con las funciones tal como están desplegadas.

## Protocolo E2E (se ejecuta ANTES y DESPUÉS de encender el flag, con la misma cuenta de prueba)

Para cada prueba se registra: respuesta completa, fragmentos recuperados con su rol (PRIMARY / comparada / CONTEXT) y su país, número de fragmentos, latencia total percibida y cualquier abstención o aviso.

Las tres preguntas son literales y exactas (fijadas por el Auditor DevOps); se usan idénticas en ANTES y DESPUÉS. La pasada ANTES (v2) se registra tal cual, sin presumir su resultado: sirve de comparación, no de criterio de aprobación.

**Prueba (a) — Honduras.**
Pregunta literal: **«¿Qué establece el artículo 45 de la Ley del Notariado?»**
Esperado DESPUÉS: cita vigente `OLA10_NOT_2006_01:LEY_NOTARIADO:45` como PRIMARY; no aparece como PRIMARY contenido de otro país; la respuesta no pierde citas que tenía en el ANTES; sin error.

**Prueba (b) — Belice (único país reconocido fuera de los 6 de v3).**
Pregunta literal: **«¿Qué establece el artículo 1 de la ley notarial de Belice?»**
Esperado DESPUÉS: mensaje de **jurisdicción no habilitada, sin búsqueda** (no se consulta el corpus ni se citan fragmentos de ningún país).

**Prueba (c) — Guatemala (país habilitado en v3, sin corpus).**
Pregunta literal: **«¿Qué establece el artículo 1 del Código de Notariado de Guatemala?»**
Esperado DESPUÉS: **nunca cita derecho hondureño**; responde con fuentes de Guatemala o **se abstiene por falta de fuentes**. Ningún fragmento de Honduras como PRIMARY ni como respaldo de la respuesta.

## Encender — [ESCRIBE] una fila en `feature_flags` (producción)

Requiere autorización expresa. Se ejecuta con `psql -v ON_ERROR_STOP=1` (si cualquier sentencia o la verificación falla, psql se detiene y la transacción no se confirma). Antes de ejecutar se sustituye `<correo_cuenta_prueba>` por el correo real **en las 3 apariciones del bloque `ENCENDER`**: (1) en el `INSERT`, (2) en la validación regex del `DO` y (3) en la comparación `allowed_emails[1]` del `DO`. Si queda alguna sin sustituir, el `DO` aborta (la validación regex cubre el marcador; la comparación detecta cualquier diferencia). El archivo con el correo real se guarda **fuera del repositorio** (carpeta temporal del CLO) y se borra tras ejecutar. Una sola fila, sin tocar otras.

**`ENCENDER` y `REVERSIÓN` se guardan y se ejecutan en archivos separados** (por ejemplo `c32_encender.sql` y `c32_revertir.sql`), cada uno con su propio `psql -v ON_ERROR_STOP=1 -f <archivo>`. **Nunca** se pega ni se ejecuta de una sola vez el bloque completo de este documento: contiene encender y revertir, y ejecutarlos seguidos dejaría el flag sin fila.

```sql
-- C.3.2 · ENCENDER · psql -v ON_ERROR_STOP=1
BEGIN;

INSERT INTO public.feature_flags (flag_name, enabled, allowed_emails, description, updated_by)
VALUES ('flag_multi_jurisdiccion_v3', true,
        ARRAY[lower(trim('<correo_cuenta_prueba>'))]::text[],
        'C.3.2: prueba controlada multi-jurisdicción v3, solo cuenta de prueba', 'CLO');

-- Verificación que aborta sola (RAISE EXCEPTION => ON_ERROR_STOP detiene psql => no hay COMMIT)
DO $$
DECLARE
  n_filas int;
  r record;
BEGIN
  IF lower(trim('<correo_cuenta_prueba>')) !~ '^[^@\s<>]+@[^@\s<>]+$' THEN
    RAISE EXCEPTION 'C.3.2: el correo no fue sustituido o no tiene forma de correo valida';
  END IF;

  SELECT count(*) INTO n_filas FROM public.feature_flags
   WHERE flag_name = 'flag_multi_jurisdiccion_v3';
  IF n_filas <> 1 THEN
    RAISE EXCEPTION 'C.3.2: se esperaba exactamente 1 fila y hay %', n_filas;
  END IF;

  SELECT * INTO r FROM public.feature_flags WHERE flag_name = 'flag_multi_jurisdiccion_v3';
  IF r.enabled IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'C.3.2: enabled no es true';
  END IF;
  IF cardinality(r.allowed_emails) IS DISTINCT FROM 1 THEN
    RAISE EXCEPTION 'C.3.2: allowed_emails debe tener exactamente 1 elemento (tiene %)', cardinality(r.allowed_emails);
  END IF;
  IF r.allowed_emails[1] IS DISTINCT FROM lower(trim('<correo_cuenta_prueba>')) THEN
    RAISE EXCEPTION 'C.3.2: allowed_emails[1] no coincide con el correo normalizado';
  END IF;
  IF r.allowed_emails[1] = '' THEN
    RAISE EXCEPTION 'C.3.2: allowed_emails[1] esta vacio';
  END IF;
END
$$;

COMMIT;

-- Consulta de control posterior (solo lectura; NO imprime el correo)
SELECT flag_name, enabled, cardinality(allowed_emails) AS n_permitidos, updated_by
  FROM public.feature_flags WHERE flag_name = 'flag_multi_jurisdiccion_v3';
-- esperado: 1 fila · enabled = true · n_permitidos = 1 · updated_by = CLO
```

Semántica (de `lib/flags.ts`): con `enabled = true` y lista no vacía, el flag es verdadero **solo** para un correo que esté en la lista (la sesión se normaliza `trim` + minúsculas); para cualquier otro usuario o sin correo, falso. La lista no debe quedar vacía (regla operativa 1). Las columnas de `feature_flags` se verificaron en producción el 8-dic-2026 (solo metadatos): `flag_name text NOT NULL` (clave primaria), `enabled boolean NOT NULL DEFAULT false`, `allowed_emails text[] NOT NULL DEFAULT '{}'`, `description text`, `updated_at timestamptz NOT NULL DEFAULT now()`, `updated_by text`; sin otras restricciones ni triggers. Se confirman de nuevo en el momento con una lectura de `information_schema` antes de escribir.

## Paso 1 — Verificación DESPUÉS (con el flag encendido solo para la cuenta de prueba)

a. **E2E DESPUÉS** con la misma cuenta y las mismas preguntas literales (pruebas (a), (b) y (c) del protocolo). Estas pasadas deben usar v3.
b. **Comparación:** se cumplen los «Esperado DESPUÉS» de las pruebas (a), (b) y (c); la latencia no empeora de forma perceptible. Cualquier diferencia se reporta tal cual, sin interpretarla a favor.
c. **Aislamiento (con una segunda cuenta que NO esté en la lista, si el CLO la facilita):** la misma pregunta de la prueba (a) debe seguir yendo por v2 (mismo resultado que el ANTES). Si no hay segunda cuenta, se deja constancia de que el aislamiento no se probó por E2E y se apoya solo en la lógica de `isFlagEnabledForUser` y sus pruebas.
d. **Recuperación aislada DESPUÉS (solo lectura):** `remedir-m-hnsw.ts --rpc --etiqueta despues --comparar <antes.json>` para constatar que ni los conteos ni el p95 de v3 empeoraron.

## Criterios de reversión (objetivos)

Se apaga el flag y se informa de inmediato si: (a) el chat da error en la pasada DESPUÉS; (b) el art. 45 deja de aparecer como PRIMARY en la prueba (a) o aparece contenido de otro país como PRIMARY; (c) la prueba (b) (Belice) no devuelve el mensaje de jurisdicción no habilitada, o realiza búsqueda o cita fragmentos de cualquier país; (d) la prueba (c) (Guatemala) cita derecho hondureño, presenta contenido de Honduras como si fuera de Guatemala, o cita artículos de Guatemala sin respaldo en fuentes recuperadas (lo correcto es responder con fuentes de Guatemala o abstenerse); (e) el p95 de v3 medido en el paso 1d supera 500 ms.

**Apagar [ESCRIBE] — reversión aprobada: `DELETE`** (vuelve al estado «sin fila»). Mismo modo `psql -v ON_ERROR_STOP=1`:

```sql
-- C.3.2 · REVERSIÓN · psql -v ON_ERROR_STOP=1
BEGIN;

DELETE FROM public.feature_flags WHERE flag_name = 'flag_multi_jurisdiccion_v3';

DO $$
BEGIN
  IF (SELECT count(*) FROM public.feature_flags WHERE flag_name = 'flag_multi_jurisdiccion_v3') <> 0 THEN
    RAISE EXCEPTION 'C.3.2 reversion: la fila sigue existiendo';
  END IF;
END
$$;

COMMIT;

SELECT count(*) AS filas_restantes FROM public.feature_flags WHERE flag_name = 'flag_multi_jurisdiccion_v3';  -- esperado: 0
```

Alternativa que conserva la fila apagada (solo si el CLO la prefiere): `UPDATE public.feature_flags SET enabled = false, updated_by = 'CLO' WHERE flag_name = 'flag_multi_jurisdiccion_v3';`. **Prohibido** apagar con `UPDATE … SET allowed_emails = '{}'` o `ARRAY[]::text[]` mientras `enabled = true` (regla operativa 1). Ninguna reversión toca otras filas.

## Lo que este procedimiento NO hace

No cambia variables de Vercel ni despliega; no toca `auth.users` ni `subscriptions`; no activa el flag para más cuentas; no aplica ninguna migración; no modifica `lib/flags.ts` (ver regla operativa 4); no usa Luna ni OLA 17 ni el paso 99. Una activación más amplia es una decisión separada del CLO.

## Efectos colaterales a declarar

El E2E por el chat de producción puede escribir registros propios de la aplicación (historial de conversación, contadores de límite de uso, métricas). Son efectos normales de usar el producto con la cuenta de prueba; no son DDL ni cambios de datos del corpus. Se declaran aquí para que la auditoría no los encuentre como sorpresa.
