import { NextRequest, NextResponse } from 'next/server';

const PUBLIC_PATHS = ['/login', '/register'];
const API_PREFIX = '/api';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Let API routes and Next.js internals pass through
  if (pathname.startsWith(API_PREFIX) || pathname.startsWith('/_next')) {
    return NextResponse.next();
  }

  const hasRefreshCookie = request.cookies.has('ts_refresh');
  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!hasRefreshCookie && !isPublicPath) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (hasRefreshCookie && isPublicPath) {
    return NextResponse.redirect(new URL('/projects', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons|images).*)'],
};
