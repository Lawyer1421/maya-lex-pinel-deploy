/**
 * Rutas públicas de marketing y aliases históricos en español.
 * Fuente única para next.config redirects y sitemap.xml — sin red, sin env.
 */

export const ALIAS_REDIRECTS: ReadonlyArray<{
  source: string;
  destination: string;
  permanent: boolean;
}> = [
  { source: '/precios', destination: '/pricing', permanent: true },
  { source: '/planes', destination: '/pricing', permanent: true },
  { source: '/cobertura', destination: '/cobertura-juridica', permanent: true },
  // Aliases de la política de reembolsos y cancelación (URL pública estable de la política de reembolsos).
  { source: '/refund', destination: '/reembolsos', permanent: true },
  { source: '/reembolsos-y-cancelacion', destination: '/reembolsos', permanent: true },
  { source: '/cancelacion', destination: '/reembolsos', permanent: true },
];

/** URLs reales que deben anunciarse en sitemap.xml (200). */
export const RUTAS_MARKETING_PUBLICAS: readonly string[] = [
  '/',
  '/pricing',
  '/cobertura-juridica',
  '/producto',
  '/herramientas',
  '/seguridad',
  '/fundador',
  '/recursos',
  '/privacidad',
  '/terminos',
  '/reembolsos',
  '/login',
  '/soluciones/abogados',
  '/soluciones/notarios',
  '/soluciones/estudiantes',
  '/soluciones/docentes',
  '/soluciones/bufetes',
  '/soluciones/universidades',
  '/soluciones/empresas',
];
