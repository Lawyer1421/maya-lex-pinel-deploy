import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';
import { ALIAS_REDIRECTS, RUTAS_MARKETING_PUBLICAS } from '@/lib/seo/rutas-publicas';
import { DIRECCION_COMPLETA, EMPRESA, telefonoLegible } from '@/lib/config/company';
import FooterV2 from '@/components/v2/FooterV2';
import InsigniasTarjetas from '@/components/v2/InsigniasTarjetas';
import TarjetaPlan from '@/components/v2/TarjetaPlan';
import { PLANES_V2 } from '@/components/v2/planes-data';
import ReembolsosPage from '@/app/reembolsos/page';
import TerminosPage, { metadata as terminosMeta } from '@/app/terminos/page';
import PrivacidadPage, { metadata as privacidadMeta } from '@/app/privacidad/page';
import { PAGINAS_PRODUCTO, PERFILES_SOLUCIONES } from '@/lib/v2/paginas-marketing';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('datos corporativos centralizados', () => {
  it('atribución, dirección y correo corporativo', () => {
    expect(EMPRESA.atribucion).toBe('Maya Lex es una plataforma SaaS operada por MAYA LEX GLOBAL LLC (Wyoming, EE. UU.).');
    expect(DIRECCION_COMPLETA).toBe('30 N Gould St Ste N, Sheridan, WY 82801, EE. UU. · Operación comercial: 6ta Ave., Zona Colonial, Choluteca, Honduras');
    expect(EMPRESA.correo).toMatch(/^contacto@[a-z.]+$/);
    expect(EMPRESA.correo).not.toMatch(/gmail/);
  });
  it('razón social y dominio del producto', () => {
    expect(EMPRESA.razonSocial).toBe('MAYA LEX GLOBAL LLC');
    expect(EMPRESA.constitucion).toBe('Wyoming, EE. UU.');
    expect(EMPRESA.dominio).toBe('mayalexhn.com');
  });
  it('teléfono legible y enlace de WhatsApp coherentes con el número E.164', () => {
    expect(telefonoLegible('+50412345678')).toBe('+504 1234-5678');
    expect(EMPRESA.telefonoE164).toMatch(/^\+[0-9]{8,15}$/);
    expect(EMPRESA.whatsappUrl).toBe(`https://wa.me/${EMPRESA.telefonoE164.replace('+', '')}`);
  });
  it('teléfonos reales de atención: principal (WhatsApp) y secundario', () => {
    // Sin NEXT_PUBLIC_WHATSAPP_NUMBER en el entorno de pruebas, rige el número principal por defecto.
    expect(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER).toBeUndefined();
    expect(EMPRESA.telefonoE164).toBe('+50433626207');
    expect(EMPRESA.telefonoVisible).toBe('+504 3362-6207');
    expect(EMPRESA.whatsappUrl).toBe('https://wa.me/50433626207');
    expect(EMPRESA.telefonoSecundarioE164).toBe('+50495553064');
    expect(EMPRESA.telefonoSecundarioVisible).toBe('+504 9555-3064');
  });
  it('ningún texto de la configuración contiene el número ficticio', () => {
    expect(JSON.stringify(EMPRESA)).not.toContain('99999999');
  });
});

describe('pie de página global', () => {
  const f = html(React.createElement(FooterV2));
  it('muestra la dirección, el correo, el teléfono y WhatsApp', () => {
    expect(f).toContain('30 N Gould St Ste N, Sheridan, WY 82801, EE. UU.');
    expect(f).toContain('6ta Ave., Zona Colonial, Choluteca, Honduras');
    expect(f).toContain(`href="mailto:${EMPRESA.correo}"`);
    expect(f).toContain(`href="tel:${EMPRESA.telefonoE164}"`);
    expect(f).toContain(`href="${EMPRESA.whatsappUrl}"`);
    expect(f).toContain(`href="tel:${EMPRESA.telefonoSecundarioE164}"`);
    expect(f).toContain('+504 3362-6207');
    expect(f).toContain('+504 9555-3064');
    expect(f).not.toContain('99999999');
  });
  it('presenta a MAYA LEX GLOBAL LLC como software y no atribuye el pie a un abogado personal', () => {
    expect(f).toContain('MAYA LEX GLOBAL LLC · Software de investigación jurídica');
    expect(f).toContain(`© 2026 ${EMPRESA.razonSocial}.`);
    expect(f.match(/MAYA LEX GLOBAL LLC/g)).toHaveLength(2);
    expect(f).not.toContain(EMPRESA.atribucion);
    expect(f).not.toContain('Abogado Fredy Omar Pinel Flores');
    expect(f).not.toContain('PINEL HN');
    expect(f).not.toContain('MAYA LEX IA');
  });
  it('enlaza a /terminos, /privacidad y /reembolsos', () => {
    for (const ruta of ['/terminos', '/privacidad', '/reembolsos']) expect(f).toContain(`href="${ruta}"`);
    expect(f).toContain('Política de Reembolsos y Cancelación');
  });
});

describe('/reembolsos y alias', () => {
  const h = html(React.createElement(ReembolsosPage));
  it('detalla planes en USD, cancelación, reembolsos y plazo de respuesta', () => {
    expect(h).toContain('USD $0');
    expect(h).toContain('USD $9');
    expect(h).toContain('USD $15');
    expect(h).toContain('Bufete y Universidad');
    expect(h).toContain('Stripe');
    expect(h).toContain('PayPal');
    expect(h).toContain('48 horas hábiles');
    expect(h).toContain(`href="tel:${EMPRESA.telefonoSecundarioE164}"`);
    expect(h).toContain(EMPRESA.whatsappUrl);
    expect(h).not.toContain('99999999');
    expect(h).toContain('cobros duplicados');
    expect(h).toContain('al concluir el período mensual ya pagado');
  });
  it('los alias /refund, /reembolsos-y-cancelacion y /cancelacion redirigen de forma permanente a /reembolsos', () => {
    for (const source of ['/refund', '/reembolsos-y-cancelacion', '/cancelacion']) {
      expect(ALIAS_REDIRECTS).toContainEqual({ source, destination: '/reembolsos', permanent: true });
    }
    expect(RUTAS_MARKETING_PUBLICAS).toContain('/reembolsos');
  });
});

describe('/terminos y /privacidad', () => {
  for (const [nombre, Page] of [['terminos', TerminosPage], ['privacidad', PrivacidadPage]] as const) {
    const h = html(React.createElement(Page));
    it(`${nombre}: identifica a Maya Lex Global LLC y no deja PayPal como único procesador ni correos @gmail.com`, () => {
      expect(h).toContain('MAYA LEX GLOBAL LLC');
      expect(h).not.toContain('Maya Lex Global LLC');
      expect(h).toContain('Wyoming');
      expect(h).toContain('no presta asesoría ni representación legal');
      expect(h).toContain('Stripe y/o PayPal (procesadores de pago autorizados)');
      expect(h).not.toMatch(/@gmail\.com/);
      expect(h).toContain(`mailto:${EMPRESA.correo}`);
      expect(h).toContain(EMPRESA.whatsappUrl);
      expect(h).toContain(`href="tel:${EMPRESA.telefonoSecundarioE164}"`);
      expect(h).toContain('+504 3362-6207');
      expect(h).toContain('+504 9555-3064');
      expect(h).not.toContain('99999999');
    });
  }
  it('terminos sección 7: hay un espacio entre «de» y la razón social', () => {
    const h = html(React.createElement(TerminosPage));
    expect(h).toContain('propiedad de MAYA LEX GLOBAL LLC');
    expect(h).not.toContain('deMAYA');
  });
  it('privacidad sección 5: la divulgación se sujeta a la ley aplicable', () => {
    const h = html(React.createElement(PrivacidadPage));
    expect(h).toContain('cuando la ley aplicable lo exija');
    expect(h).not.toContain('ley hondureña');
  });
  it('los títulos de metadata usan Maya Lex y no MAYA LEX IA', () => {
    expect(terminosMeta.title).toBe('Términos y Condiciones — Maya Lex');
    expect(privacidadMeta.title).toBe('Política de Privacidad — Maya Lex');
    for (const pagina of Object.values(PAGINAS_PRODUCTO)) {
      expect(pagina.metaTitle.endsWith(' — Maya Lex')).toBe(true);
      expect(pagina.metaTitle.indexOf('Maya Lex')).toBe(pagina.metaTitle.lastIndexOf('Maya Lex'));
    }
    for (const pagina of Object.values(PERFILES_SOLUCIONES)) {
      expect(pagina.metaTitle.startsWith('Maya Lex para ')).toBe(true);
      expect(pagina.metaTitle.endsWith(' — Maya Lex')).toBe(false);
      expect(pagina.metaTitle.indexOf('Maya Lex')).toBe(pagina.metaTitle.lastIndexOf('Maya Lex'));
    }
  });
  it('terminos: contrato con Maya Lex Global LLC (Wyoming) regido por las leyes de Wyoming, sin perjuicio de normas imperativas de consumo', () => {
    const h = html(React.createElement(TerminosPage));
    expect(h).toContain('Entidad contratante, ley aplicable y jurisdicción');
    expect(h).toContain('El contrato de suscripción SaaS se celebra con <strong>MAYA LEX GLOBAL LLC</strong>');
    expect(h).toContain('tribunales estatales o federales competentes del Estado de Wyoming, Estados Unidos de América');
    expect(h).toContain('constituida bajo las leyes del Estado de Wyoming, Estados Unidos de América');
    expect(h).toContain('se rige por las leyes del Estado de Wyoming, EE. UU.');
    expect(h).toContain('normas imperativas de protección al consumidor de su país de residencia');
    expect(h).not.toContain('tribunales competentes de Choluteca');
  });
});

describe('/exequatur: precio con moneda', () => {
  it('las etiquetas del Plan Notarial muestran USD $15 / mes', () => {
    const { readFileSync } = require('fs') as typeof import('fs');
    for (const f of ['components/v2/exequatur/OfertaExequatur.tsx', 'app/exequatur/diagnostico-demo/page.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src).toContain('USD $15 / mes');
      expect(src).not.toMatch(/[^D] \$15\/mes/);
    }
  });
});

describe('/pricing: precios en USD, insignias y enlace a reembolsos', () => {
  it('todos los precios de pago muestran la moneda USD y la referencia en lempiras', () => {
    const ac = html(React.createElement(TarjetaPlan, { plan: PLANES_V2.find((p) => p.id === 'academico')! }));
    const pr = html(React.createElement(TarjetaPlan, { plan: PLANES_V2.find((p) => p.id === 'profesional')! }));
    expect(ac).toContain('USD $9');
    expect(pr).toContain('USD $15');
    expect(ac).toMatch(/≈ L 245/);
    expect(pr).toMatch(/≈ L 405/);
  });
  it('las tarjetas con botón de suscripción muestran Visa, Mastercard y American Express y el enlace a /reembolsos', () => {
    const pr = html(React.createElement(TarjetaPlan, { plan: PLANES_V2.find((p) => p.id === 'profesional')! }));
    for (const marca of ['Visa', 'Mastercard', 'American Express']) expect(pr).toContain(`aria-label="${marca}"`);
    expect(pr).toContain('href="/reembolsos"');
    expect(html(React.createElement(InsigniasTarjetas))).toContain('Política de Reembolsos y Cancelación');
  });
});

describe('redirección canónica http/www → https://mayalexhn.com (308)', () => {
  const pedir = (url: string, proto?: string) => {
    const u = new URL(url);
    return middleware(new NextRequest(url, { headers: { host: u.host, ...(proto ? { 'x-forwarded-proto': proto } : {}) } }));
  };
  it('http://mayalexhn.com responde 308 a https://mayalexhn.com conservando ruta y parámetros', () => {
    const r = pedir('http://mayalexhn.com/pricing?plan=pro', 'http');
    expect(r.status).toBe(308);
    expect(r.headers.get('location')).toBe('https://mayalexhn.com/pricing?plan=pro');
  });
  it('http://www.mayalexhn.com y https://www.mayalexhn.com responden 308 al host sin www', () => {
    expect(pedir('http://www.mayalexhn.com/', 'http').headers.get('location')).toBe('https://mayalexhn.com/');
    const r = pedir('https://www.mayalexhn.com/terminos', 'https');
    expect(r.status).toBe(308);
    expect(r.headers.get('location')).toBe('https://mayalexhn.com/terminos');
  });
  it('las rutas /api/* no se redirigen (webhooks externos), ni por http ni por www', () => {
    for (const [u, p] of [['http://mayalexhn.com/api/stripe/webhook', 'http'], ['http://www.mayalexhn.com/api/paypal/webhook', 'http'], ['https://www.mayalexhn.com/api/chat', 'https'], ['http://mayalexhn.com/api', 'http']] as const) {
      const r = pedir(u, p);
      expect(r.status).toBe(200);
      expect(r.headers.get('location')).toBeNull();
    }
  });
  it('https://mayalexhn.com, localhost y previews pasan sin redirección', () => {
    for (const [u, p] of [['https://mayalexhn.com/', 'https'], ['http://localhost:3000/', 'http'], ['http://maya-preview.vercel.app/', 'http']] as const) {
      const r = pedir(u, p);
      expect(r.status).toBe(200);
      expect(r.headers.get('location')).toBeNull();
    }
  });
});
