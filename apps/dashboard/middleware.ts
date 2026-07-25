import { NextRequest, NextResponse } from 'next/server';
import { decodeToken } from '@/lib/jwt';

/**
 * Next.js Middleware — protects all admin routes.
 * Redirects to /login if no valid JWT cookie.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public routes — skip auth check
  const publicPaths = ['/login', '/api/auth/login'];
  if (publicPaths.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // API routes — return 401 instead of redirect (handled by auth-middleware.ts in route handlers)
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  // Check auth cookie for page routes
  const token = request.cookies.get('auth-token')?.value;

  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  const admin = decodeToken(token);

  if (!admin) {
    // Token expired or invalid — redirect to login
    const response = NextResponse.redirect(new URL('/login', request.url));
    response.cookies.delete('auth-token');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
