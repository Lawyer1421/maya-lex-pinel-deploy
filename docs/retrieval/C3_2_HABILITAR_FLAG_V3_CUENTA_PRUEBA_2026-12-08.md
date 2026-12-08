# C.3.2 — Habilitar `flag_multi_jurisdiccion_v3` solo para la cuenta de prueba y verificar E2E el art. 45 del Notariado · 2026-12-08

**Estado: DOCUMENTADO, NO EJECUTADO.** Este procedimiento no se ejecuta sin (1) la auditoría del Auditor DevOps de este documento, (2) que C.3.1 esté aplicada y verificada en producción, y (3) una autorización expresa del CLO que nombre el paso. Todo lo que aquí es escritura está marcado **[ESCRIBE]**.

**Contexto.** Hoy `flag_multi_jurisdiccion_v3` no tiene fila en `feature_flags` de producción, así que el flag está apagado para todos y todo el tráfico va por `buscar_biblioteca_v2` (ver `lib/flags.ts`: fila ausente = `false`). Con C.3.1 aplicada, `buscar_biblioteca_v3` queda con `relaxed_order` y tope 10000 (p95 109,6 ms con 20/20 en la medición del 8-dic-2026), pero nadie la usa hasta encender el flag. Esta prueba lo enciende para **una sola cuenta** y compara antes/después.

**Nota sobre la norma.** El caso se llama «art. 45 del Código del Notariado». En el corpus, el fragmento medido es `OLA10_NOT_2006_01:LEY_NOTARIADO:45` (Ley del Notariado, art. 45). **Antes de ejecutar, el CLO confirma que ese es el artículo a verificar** y se fija la pregunta exacta (texto literal) que se usará en las dos pasadas.

## Precondiciones (todas deben cumplirse; si una falla, no se continúa)

1. C.3.1 aplicada en producción y verificada: `md5(prosrc)` de v3 = `014170b079719e734134dee986f7b28b`, `proconfig` de v3 con `search_path=public, pg_temp`, `hnsw.iterative_scan=relaxed_order`, `hnsw.max_scan_tuples=10000`; `anon` sin EXECUTE; `buscar_biblioteca_v2` con md5 `ad99a36b…` y sin `proconfig`.
2. El despliegue de producción contiene el código que lee el flag (`app/api/chat/route.ts`, `semantic-retriever.ts`). Se verifica en el despliegue vigente, sin cambiar variables ni desplegar.
3. La **cuenta de prueba** está identificada por el CLO (correo en minúsculas). El correo se pasa por canal privado en el momento de la ejecución; **no se escribe en este documento, en el repositorio, en logs ni en informes** (en los informes: «cuenta de prueba»).
4. Autorización expresa del CLO para el paso [ESCRIBE] de la sección «Encender», con su texto literal.

## Paso 0 — Línea base ANTES (solo lectura)

Con el flag todavía sin fila:

a. **Lectura de estado** (solo agregados; sin `auth.users` ni `subscriptions`): `SELECT count(*) FROM feature_flags WHERE flag_name = 'flag_multi_jurisdiccion_v3';` → debe ser `0`.
b. **E2E ANTES** con la cuenta de prueba, desde la aplicación de producción: la pregunta fijada sobre el art. 45. Registrar: respuesta completa, fragmentos recuperados con su rol (PRIMARY / comparada / CONTEXT), si el art. 45 aparece como PRIMARY, número de fragmentos, latencia total percibida y cualquier abstención. Esta pasada usa v2 (flag apagado).
c. **Recuperación aislada ANTES (solo lectura, sin pasar por el chat):** `npx tsx scripts/retrieval/remedir-m-hnsw.ts --rpc --etiqueta antes --destino prod --ref thgrhueckkjdutjvcufp --autorizacion "<texto del CLO>"` (transacción `READ ONLY`, `ROLLBACK`). Deja v2 y v3 medidas con las funciones tal como están desplegadas.

## Encender — [ESCRIBE] una fila en `feature_flags` (producción)

Requiere autorización expresa. Una sola sentencia, en transacción, con verificación y sin tocar otras filas:

```sql
BEGIN;
INSERT INTO feature_flags (flag_name, enabled, allowed_emails, description, updated_by)
VALUES ('flag_multi_jurisdiccion_v3', true, ARRAY['<correo_cuenta_prueba_en_minusculas>'],
        'C.3.2: prueba controlada multi-jurisdicción v3, solo cuenta de prueba', 'CLO');
-- verificación dentro de la misma transacción, antes de COMMIT:
SELECT flag_name, enabled, cardinality(allowed_emails) AS n_permitidos
  FROM feature_flags WHERE flag_name = 'flag_multi_jurisdiccion_v3';   -- esperado: 1 fila, enabled = true, n_permitidos = 1
COMMIT;
```

Semántica (de `lib/flags.ts`): con `enabled = true` y lista no vacía, el flag es verdadero **solo** para un correo que esté en la lista (normalizado `trim` + minúsculas); para cualquier otro usuario o sin correo, falso. La lista **no debe quedar vacía**: vacía con `enabled = true` significa «activo para todos» (el flag no está en `FLAGS_LISTA_VACIA_CERRADA`). Las columnas exactas de `feature_flags` (`flag_name, enabled, allowed_emails, description, updated_at, updated_by`) se confirman en el momento con una lectura de `information_schema` antes de escribir.

## Paso 1 — Verificación DESPUÉS (con el flag encendido solo para la cuenta de prueba)

a. **E2E DESPUÉS** con la misma cuenta y la misma pregunta literal: mismos registros que en el paso 0b. Esta pasada debe usar v3 con país `HN`.
b. **Comparación:** el art. 45 sigue apareciendo como PRIMARY; no aparecen fragmentos de otros países como PRIMARY; la respuesta no pierde citas que tenía antes; la latencia no empeora de forma perceptible. Cualquier diferencia se reporta tal cual, sin interpretarla a favor.
c. **Aislamiento (con una segunda cuenta que NO esté en la lista, si el CLO la facilita):** la misma pregunta debe seguir yendo por v2 (mismo resultado que el ANTES). Si no hay segunda cuenta, se deja constancia de que el aislamiento no se probó por E2E y se apoya solo en la lógica de `isFlagEnabledForUser` y sus pruebas.
d. **Recuperación aislada DESPUÉS (solo lectura):** `remedir-m-hnsw.ts --rpc --etiqueta despues --comparar <antes.json>` para constatar que ni los conteos ni el p95 de v3 empeoraron.

## Criterios de reversión (objetivos)

Se apaga el flag y se informa de inmediato si: (a) el chat da error en la pasada DESPUÉS; (b) el art. 45 deja de aparecer como PRIMARY o aparece contenido de otro país como PRIMARY; (c) el p95 de v3 medido en el paso 1d supera 500 ms.

**Apagar [ESCRIBE]:** `UPDATE feature_flags SET enabled = false, updated_by = 'CLO' WHERE flag_name = 'flag_multi_jurisdiccion_v3';` (alternativa más limpia: `DELETE` de esa fila para volver al estado «sin fila»). Se verifica con la misma lectura de la sección «Encender». No toca ninguna otra fila.

## Lo que este procedimiento NO hace

No cambia variables de Vercel ni despliega; no toca `auth.users` ni `subscriptions`; no activa el flag para más cuentas; no aplica ninguna migración; no usa Luna ni OLA 17 ni el paso 99. Una activación más amplia es una decisión separada del CLO.

## Efectos colaterales a declarar

El E2E por el chat de producción puede escribir registros propios de la aplicación (historial de conversación, contadores de límite de uso, métricas). Son efectos normales de usar el producto con la cuenta de prueba; no son DDL ni cambios de datos del corpus. Se declaran aquí para que la auditoría no los encuentre como sorpresa.
