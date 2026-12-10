import { NextRequest, NextResponse } from 'next/server';

/** Host canónico de producción. */
export const HOST_CANONICO = 'mayalexhn.com';

/**
 * Redirección canónica de producción: `http://mayalexhn.com`, `http://www.mayalexhn.com` y `https://www.mayalexhn.com` responden
 * 308 Permanent Redirect a `https://mayalexhn.com` (misma ruta y mismos parámetros). Solo actúa sobre estos dos hosts: localhost,
 * los previews de Vercel y cualquier otro host pasan sin cambios. Las rutas `/api/*` NUNCA se redirigen (webhooks externos). Nunca lanza: si algo falta, deja pasar la petición.
 */
export function middleware(request: NextRequest) {
  try {
    const ruta = request.nextUrl.pathname;
    if (ruta === '/api' || ruta.startsWith('/api/')) return NextResponse.next();
    const host = (request.headers.get('host') ?? request.nextUrl.hostname ?? '').toLowerCase().split(':')[0];
    if (host === HOST_CANONICO || host === `www.${HOST_CANONICO}`) {
      const proto = (request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '')).split(',')[0].trim().toLowerCase();
      if (host !== HOST_CANONICO || proto === 'http') {
        const destino = request.nextUrl.clone();
        destino.protocol = 'https:';
        destino.hostname = HOST_CANONICO;
        destino.port = '';
        return NextResponse.redirect(destino, 308);
      }
    }
  } catch {
    // fail-open: una petición nunca debe terminar en 500 por la lógica de redirección.
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
