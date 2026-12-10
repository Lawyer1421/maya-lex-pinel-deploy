import type { Metadata } from 'next';
import PaginaLegal from '@/components/v2/PaginaLegal';
import { EMPRESA } from '@/lib/config/company';
import { PRECIOS_PLAN, formatoLempiras, formatoUsd } from '@/lib/plan-limits';

export const metadata: Metadata = {
  title: 'Política de Reembolsos y Cancelación — MAYA LEX',
  description:
    'Planes, facturación recurrente mensual en USD, cancelación de la suscripción, reembolsos y resolución de incidencias de cobro de Maya Lex.',
};

const VIGENCIA = '10 de diciembre de 2026';

export default function Page() {
  return (
    <PaginaLegal titulo="Política de Reembolsos y Cancelación" vigenciaDesde={VIGENCIA}>
      <section>
        <h2>1. Titular y alcance</h2>
        <p>
          {EMPRESA.atribucion} Esta política regula la facturación, la cancelación y los reembolsos de las
          suscripciones de pago de Maya Lex y forma parte de los <a href="/terminos">Términos y Condiciones</a>
          {' '}(sección 4) y de la <a href="/privacidad">Política de Privacidad</a>.
        </p>
      </section>

      <section>
        <h2>2. Planes y facturación recurrente</h2>
        <p>
          Todos los precios se expresan y se cobran en dólares estadounidenses (<strong>USD</strong>). Los planes de
          pago se facturan de forma recurrente cada mes, por adelantado, hasta que la suscripción se cancele.
        </p>
        <ul>
          <li><strong>Explorar:</strong> {formatoUsd(0)} / mes. Plan gratuito con consultas diarias limitadas, sin tarjeta.</li>
          <li>
            <strong>Académico:</strong> {formatoUsd(PRECIOS_PLAN.academico.usd)} / mes (referencia aproximada:
            {' '}{formatoLempiras(PRECIOS_PLAN.academico.lempiras)} / mes).
          </li>
          <li>
            <strong>Premium:</strong> {formatoUsd(PRECIOS_PLAN.premium.usd)} / mes (referencia aproximada:
            {' '}{formatoLempiras(PRECIOS_PLAN.premium.lempiras)} / mes).
          </li>
          <li>
            <strong>Planes institucionales (Bufete y Universidad):</strong> precio y condiciones personalizados, acordados por escrito
            con cada institución.
          </li>
        </ul>
        <p>
          La equivalencia en lempiras es solo informativa; el cargo se realiza en USD y el importe final en moneda local
          depende del tipo de cambio y de las condiciones de su banco o emisor. Los pagos se procesan mediante Stripe
          y/o PayPal (procesadores de pago autorizados); Maya Lex no almacena números de tarjeta.
        </p>
      </section>

      <section>
        <h2>3. Cancelación</h2>
        <ul>
          <li>Puede cancelar su suscripción en cualquier momento desde el panel de su cuenta o escribiendo al correo de soporte indicado en la sección 5.</li>
          <li>La cancelación detiene las renovaciones futuras. No genera nuevos cargos.</li>
          <li>La cancelación surte efecto al concluir el período mensual ya pagado: conserva el acceso a su plan hasta esa fecha y después pasa al plan gratuito.</li>
        </ul>
      </section>

      <section>
        <h2>4. Reembolsos y disputas</h2>
        <p>
          Maya Lex ofrece acceso digital inmediato a software SaaS y a bases documentales. Por ese motivo{' '}
          <strong>no se emiten reembolsos prorrateados por períodos ya iniciados</strong>, salvo en estos casos:
        </p>
        <ul>
          <li>cobros duplicados;</li>
          <li>errores técnicos verificables de facturación; o</li>
          <li>cuando una norma imperativa aplicable exija el reembolso.</li>
        </ul>
        <p>
          Si usted considera que un cargo es incorrecto, le pedimos que nos escriba antes de abrir una disputa ante su
          banco o emisor, para poder corregirlo con rapidez. Los reembolsos aprobados se devuelven al mismo medio de pago
          utilizado, a través del procesador correspondiente.
        </p>
      </section>

      <section>
        <h2>5. Contacto y plazo de respuesta</h2>
        <p>
          Para cancelaciones, reembolsos o cualquier incidencia de cobro escriba a{' '}
          <a href={`mailto:${EMPRESA.correo}`}>{EMPRESA.correo}</a> o por WhatsApp al{' '}
          <a href={EMPRESA.whatsappUrl} rel="noopener noreferrer">{EMPRESA.telefonoVisible}</a> (WhatsApp) o al{' '}
          <a href={`tel:${EMPRESA.telefonoSecundarioE164}`}>{EMPRESA.telefonoSecundarioVisible}</a>. Indique el correo de su cuenta y,
          si es posible, la fecha y el importe del cargo. Respondemos en un plazo máximo de {EMPRESA.plazoRespuestaCobros}{' '}
          para resolver la incidencia.
        </p>
        <p>
          {EMPRESA.razonSocial} · {EMPRESA.direccionLegal} · Operación comercial: {EMPRESA.direccionOperacion}.
        </p>
      </section>
    </PaginaLegal>
  );
}
