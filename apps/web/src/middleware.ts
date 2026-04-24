import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get('session');

  // Allow login and public pages without session
  if (pathname === '/login' || pathname === '/') {
    return NextResponse.next();
  }

  // Protect all other pages - redirect to login if no session
  if (!sessionCookie) {
    const loginUrl = new URL('/login', request.url);
    const redirectTarget = `${request.nextUrl.pathname}${request.nextUrl.search}`;

    // Only pass the redirect param when it is a safe internal path.
    // Prevents open-redirect attacks where a crafted URL could send the user
    // to an external domain after login.
    const isSafeRedirect =
      redirectTarget.startsWith('/') &&
      !redirectTarget.startsWith('//') &&
      !redirectTarget.includes(':\\');

    if (isSafeRedirect) {
      loginUrl.searchParams.set('redirect', redirectTarget);
    }

    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next|favicon.ico|static).*)'],
};
