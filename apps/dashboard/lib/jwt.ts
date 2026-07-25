import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'default-dev-secret-change-in-production';
const JWT_EXPIRY = '24h';

export interface JWTPayload {
  adminId: string;
  email: string;
}

/**
 * Sign a JWT token with admin payload
 */
export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY });
}

/**
 * Verify and decode a JWT token
 */
export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch (err) {
    console.error('[JWT Verification Error]:', err);
    return null;
  }
}

/**
 * Decode a JWT token's payload without signature verification (safe for Edge Runtime / Middleware)
 */
export function decodeToken(token: string): JWTPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    const data = JSON.parse(jsonPayload) as JWTPayload & { exp?: number };

    // Check expiration
    if (data.exp && Date.now() >= data.exp * 1000) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}
