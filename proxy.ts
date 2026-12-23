import { NextRequest, NextResponse } from 'next/server';

/** Protect the single-operator dashboard and credential-backed API routes. */
export function proxy(request: NextRequest) {
  if(request.nextUrl.pathname==='/api/track')return NextResponse.next();
  const username = process.env.DASHBOARD_USER;
  const password = process.env.DASHBOARD_PASSWORD;
  if (!username || !password) {
    if (process.env.NODE_ENV !== 'production') return NextResponse.next();
    return new NextResponse('Dashboard credentials are not configured.', {status:503});
  }
  const authorization = request.headers.get('authorization');
  if (authorization?.startsWith('Basic ')) {
    try {
      const decoded = atob(authorization.slice(6));
      const splitAt = decoded.indexOf(':');
      if (splitAt > -1 && decoded.slice(0, splitAt) === username && decoded.slice(splitAt + 1) === password) return NextResponse.next();
    } catch { /* Invalid base64 is treated as missing credentials. */ }
  }
  return new NextResponse('Authentication required.', {status:401,headers:{'WWW-Authenticate':'Basic realm="Parkfolio", charset="UTF-8"','Cache-Control':'no-store'}});
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|brand/).*)'] };
