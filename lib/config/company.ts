/**
 * Datos corporativos y de contacto de Maya Lex: ÚNICA fuente para el pie de página, /terminos, /privacidad, /reembolsos,
 * /pricing y los enlaces de contacto. No duplicar estos valores en componentes.
 *
 * PENDIENTE DE CONFIRMAR POR EL TITULAR antes de publicar:
 *  - `telefonoE164`: número principal de soporte y WhatsApp. Se lee primero de NEXT_PUBLIC_WHATSAPP_NUMBER; si no está
 *    definida (o no es un número E.164 válido) se usa +50433626207. El secundario (+50495553064) es fijo.
 *  - `correo`: es el correo corporativo que ya usaban /cuenta y los planes Bufete/Universidad. Si se prefiere
 *    contacto@mayalexhn.com, es un único cambio aquí.
 */

const TELEFONO_PRINCIPAL = '+50433626207';
const TELEFONO_SECUNDARIO = '+50495553064';

function soloNumeroE164(v: string | undefined): string {
  const limpio = (v ?? '').trim().replace(/[^0-9+]/g, '');
  return /^\+[0-9]{8,15}$/.test(limpio) ? limpio : TELEFONO_PRINCIPAL;
}

const telefonoE164 = soloNumeroE164(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);

/** «+50412345678» → «+504 1234-5678» (solo para números hondureños de 8 dígitos; otros se muestran tal cual). */
export function telefonoLegible(e164: string): string {
  const m = /^\+504([0-9]{4})([0-9]{4})$/.exec(e164);
  return m ? `+504 ${m[1]}-${m[2]}` : e164;
}

export const EMPRESA = Object.freeze({
  marca: 'Maya Lex',
  razonSocial: 'MAYA LEX GLOBAL LLC',
  dominio: 'mayalexhn.com',
  constitucion: 'Wyoming, EE. UU.',
  atribucion: 'Maya Lex es una plataforma SaaS operada por Maya Lex Global LLC (Wyoming, EE. UU.).',
  correo: 'contacto@abogadofredypinelfirmalegal.com',
  telefonoE164,
  telefonoVisible: telefonoLegible(telefonoE164),
  /** Teléfono secundario de atención al cliente. */
  telefonoSecundarioE164: TELEFONO_SECUNDARIO,
  telefonoSecundarioVisible: telefonoLegible(TELEFONO_SECUNDARIO),
  whatsappUrl: `https://wa.me/${telefonoE164.replace(/[^0-9]/g, '')}`,
  direccionLegal: '30 N Gould St Ste N, Sheridan, WY 82801, EE. UU.',
  direccionOperacion: '6ta Ave., Zona Colonial, Choluteca, Honduras',
  /** Plazo de respuesta a incidencias de cobro. */
  plazoRespuestaCobros: '48 horas hábiles',
});

export const DIRECCION_COMPLETA = `${EMPRESA.direccionLegal} · Operación comercial: ${EMPRESA.direccionOperacion}`;
export const MAILTO_CONTACTO = `mailto:${EMPRESA.correo}`;
