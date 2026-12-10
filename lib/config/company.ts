/**
 * Datos corporativos y de contacto de Maya Lex: ÚNICA fuente para el pie de página, /terminos, /privacidad, /reembolsos,
 * /pricing y los enlaces de contacto. No duplicar estos valores en componentes.
 *
 * PENDIENTE DE CONFIRMAR POR EL TITULAR antes de publicar:
 *  - `telefonoE164`: si NEXT_PUBLIC_WHATSAPP_NUMBER no está definida en el despliegue, se usa el valor de reserva que ya
 *    traía el repositorio (+50499999999, marcador de posición). Defina la variable en Vercel con el número comercial real.
 *  - `correo`: es el correo corporativo que ya usaban /cuenta y los planes Bufete/Universidad. Si se prefiere
 *    contacto@mayalexhn.com, es un único cambio aquí.
 */

const TELEFONO_RESERVA = '+50499999999';

function soloNumeroE164(v: string | undefined): string {
  const limpio = (v ?? '').trim().replace(/[^0-9+]/g, '');
  return /^\+[0-9]{8,15}$/.test(limpio) ? limpio : TELEFONO_RESERVA;
}

const telefonoE164 = soloNumeroE164(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);

/** «+50499999999» → «+504 9999-9999» (solo para números hondureños de 8 dígitos; otros se muestran tal cual). */
export function telefonoLegible(e164: string): string {
  const m = /^\+504([0-9]{4})([0-9]{4})$/.exec(e164);
  return m ? `+504 ${m[1]}-${m[2]}` : e164;
}

export const EMPRESA = Object.freeze({
  marca: 'Maya Lex',
  razonSocial: 'Maya Lex Global LLC',
  constitucion: 'Wyoming, EE. UU.',
  atribucion: 'Maya Lex es una plataforma SaaS operada por Maya Lex Global LLC (Wyoming, EE. UU.).',
  correo: 'contacto@abogadofredypinelfirmalegal.com',
  telefonoE164,
  telefonoVisible: telefonoLegible(telefonoE164),
  whatsappUrl: `https://wa.me/${telefonoE164.replace(/[^0-9]/g, '')}`,
  direccionLegal: '30 N Gould St Ste N, Sheridan, WY 82801, EE. UU.',
  direccionOperacion: '6ta Ave., Zona Colonial, Choluteca, Honduras',
  /** Plazo de respuesta a incidencias de cobro. */
  plazoRespuestaCobros: '48 horas hábiles',
});

export const DIRECCION_COMPLETA = `${EMPRESA.direccionLegal} · Operación comercial: ${EMPRESA.direccionOperacion}`;
export const MAILTO_CONTACTO = `mailto:${EMPRESA.correo}`;
