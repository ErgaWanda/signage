import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { verifyToken, type JWTPayload } from './jwt';

/**
 * Auth middleware for API routes.
 * Extracts JWT from httpOnly cookie, verifies, and returns admin payload.
 * Returns 401 response if invalid/missing.
 */
export async function requireAuth(): Promise<
  { admin: JWTPayload } | { error: NextResponse }
> {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value;

  if (!token) {
    return {
      error: NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      ),
    };
  }

  const admin = verifyToken(token);

  if (!admin) {
    return {
      error: NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      ),
    };
  }

  return { admin };
}
