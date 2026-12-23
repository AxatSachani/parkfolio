import { NextRequest, NextResponse } from 'next/server';
import { credentialsMatch, crossSiteWriteReason } from '@/lib/request-guard';

/** Protects the single-operator dashboard and its APIs. The public collector (/api/track) is the only open route. */
export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === '/api/track') return NextResponse.next();
  const refused = crossSiteWriteReason({
    method: request.method,
    host: request.headers.get('host'),
    forwardedHost: request.headers.get('x-forwarded-host'),
    origin: request.headers.get('origin'),
    secFetchSite: request.headers.get('sec-fetch-site'),
    contentType: request.headers.get('content-type'),
  });
  if (refused) return NextResponse.json({ error: refused }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  const username = process.env.DASHBOARD_USER;
  const password = process.env.DASHBOARD_PASSWORD;
  if (!username || !password) {
    if (process.env.NODE_ENV !== 'production') return NextResponse.next();
    return new NextResponse('Dashboard credentials are not configured.', { status: 503 });
  }
  if (!credentialsMatch(request.headers.get('authorization'), username, password)) {
    return new NextResponse('Authentication required.', {
      status: 401,
      headers: { 'WWW-Authenticate': 'Basic realm="Parkfolio", charset="UTF-8"', 'Cache-Control': 'no-store' },
    });
  }
  return NextResponse.next();
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|brand/).*)'] };
