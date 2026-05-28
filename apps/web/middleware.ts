import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

/**
 * Middleware global. Refresca sessão Supabase em toda request e protege
 * rotas autenticadas. Rotas listadas em `PUBLIC_PATHS` são liberadas.
 */

const PUBLIC_PATHS = [
  '/',
  '/sign-in',
  '/sign-up',
  '/reset',
  '/reset/confirm',
  '/termos',
  '/api/health',
];

const PUBLIC_PREFIXES = ['/galeria/', '/contrato/', '/api/public/', '/api/webhook/'];

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export async function middleware(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  if (!user && !isPublic(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = '/sign-in';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (user && (pathname === '/sign-in' || pathname === '/sign-up')) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match em tudo, EXCETO:
     * - _next/static, _next/image, favicon
     * - assets estáticos (.svg, .png, .jpg, etc.)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
