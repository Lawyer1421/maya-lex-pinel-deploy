import type { Metadata } from 'next';
import Link from 'next/link';
import NavV2 from '@/components/v2/NavV2';
import FooterV2 from '@/components/v2/FooterV2';
import FAQV2 from '@/components/v2/FAQV2';
import TarjetaPlan from '@/components/v2/TarjetaPlan';
import { PLANES_V2 } from '@/components/v2/planes-data';
import { pagoConTarjetaDisponible } from '@/lib/billing/tarjeta';

export const metadata: Metadata = {
  title: 'Planes y Precios — MAYA LEX IA',
  description: 'Planes para abogados, estudiantes, docentes, bufetes y universidades.',
};

const PREGUNTAS_PRECIOS = [
  {
    pregunta: '¿Puedo pagar ahora mismo?',
    respuesta:
      'Sí — los planes Académico y Premium se activan de inmediato a través de PayPal. '
      + 'Bufete y Universidad se coordinan directamente con nuestro equipo.',
  },
  {
    pregunta: '¿Qué pasa con mi suscripción actual?',
    respuesta: 'Las suscripciones activas existentes no se ven afectadas por este rediseño de precios.',
  },
  {
    pregunta: '¿Qué significa "sujeto a política de uso razonable"?',
    respuesta:
      'Que el plan no es de volumen verdaderamente ilimitado — existe un límite técnico y económico razonable para '
      + 'evitar abuso, comunicado con claridad antes de suscribirse.',
  },
  {
    pregunta: '¿Puedo cambiar de plan después?',
    respuesta: 'Sí — contáctanos y coordinamos el cambio de plan sobre tu suscripción activa.',
  },
];

export default function PricingPageV2() {
  // Stripe apagado (por defecto) = solo PayPal, exactamente como antes. Se evalúa en el servidor: /pricing es estática, así que activar o
  // desactivar STRIPE_ENABLED surte efecto en el siguiente despliegue (igual que cualquier variable de entorno en Vercel).
  const conTarjeta = PLANES_V2.some((p) => pagoConTarjetaDisponible(p.paypalTier));
  return (
    <div className="min-h-screen bg-obsidian text-ivory">
      <NavV2 />
      <main>
        <section className="px-4 pb-8 pt-16 text-center sm:px-6">
          <h1 className="font-serif text-4xl font-bold text-ivory sm:text-5xl">Planes y precios</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ivory-dim">
            Un plan para cada etapa de la práctica jurídica — desde explorar hasta administrar un bufete completo.
          </p>
          <p className="mx-auto mt-3 max-w-xl text-xs text-ivory-muted">
            Las suscripciones Académico y Premium se procesan de forma segura mediante {conTarjeta ? 'PayPal o tarjeta (Stripe)' : 'PayPal'} y tienen renovación mensual automática.
          </p>
        </section>

        <section className="mx-auto max-w-4xl px-4 pb-2 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-jade/25 bg-obsidian-light px-6 py-5 text-center sm:flex-row sm:text-left">
            <div>
              <p className="font-serif text-lg font-semibold text-ivory">Plan Notarial — Preparación para el Exequátur</p>
              <p className="mt-1 text-sm text-ivory-dim">
                Incluido en el Plan Premium (USD $15 / mes): diagnóstico de colocación, simulador de examen y plan
                de estudio personalizado para el Exequátur de Notario ante la Corte Suprema de Justicia.
              </p>
            </div>
            <Link
              href="/exequatur"
              className="shrink-0 rounded-xl bg-jade-deep px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-jade/20 transition hover:bg-jade-dark focus-visible:ring-2 focus-visible:ring-jade focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian"
            >
              Ver Plan Notarial →
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {PLANES_V2.map((plan) => (
              <TarjetaPlan key={plan.id} plan={plan} nivelTitulo="h2" pagoConTarjeta={pagoConTarjetaDisponible(plan.paypalTier)} />
            ))}
          </div>
        </section>

        <FAQV2 titulo="Preguntas sobre precios" preguntas={PREGUNTAS_PRECIOS} />
      </main>
      <FooterV2 />
    </div>
  );
}
