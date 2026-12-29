import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Context, Next } from 'hono';
import type { AppBindings, AppVariables } from './env';

type AppContext = Context<{ Bindings: AppBindings; Variables: AppVariables }>;

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

function getJwks(jwksUrl: string) {
  let cached = jwksCache.get(jwksUrl);
  if (!cached) {
    cached = createRemoteJWKSet(new URL(jwksUrl));
    jwksCache.set(jwksUrl, cached);
  }
  return cached;
}

function extractBearerOrCookie(c: AppContext): string | null {
  const authHeader = c.req.header('Authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookie = c.req.header('Cookie') ?? '';
  const match = cookie.match(/(?:^|;\s*)marchia_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/** Require a verified Neon Auth JWT (fails closed if JWKS is unconfigured in production). */
export async function requireAuth(c: AppContext, next: Next) {
  const token = extractBearerOrCookie(c);
  if (!token) {
    return c.json({ error: 'Authentication required' }, 401);
  }

  const jwksUrl = c.env.NEON_AUTH_JWKS_URL;
  if (!jwksUrl) {
    if ((c.env.APP_ENV ?? 'development') === 'development' && token.startsWith('dev:')) {
      c.set('userId', token.slice(4));
      return next();
    }
    return c.json({ error: 'NEON_AUTH_JWKS_URL is not configured' }, 503);
  }

  try {
    const jwks = getJwks(jwksUrl);
    const { payload } = await jwtVerify(token, jwks, {
      issuer: c.env.NEON_AUTH_ISSUER || undefined,
    });
    if (!payload.sub) {
      return c.json({ error: 'Invalid token subject' }, 401);
    }
    c.set('userId', payload.sub);
    if (typeof payload.email === 'string') {
      c.set('userEmail', payload.email);
    }
    return next();
  } catch {
    return c.json({ error: 'Invalid or expired session token' }, 401);
  }
}

/** Verify Cloudflare Turnstile token against siteverify API. */
export async function verifyTurnstile(
  token: string | undefined,
  secret: string | undefined,
  remoteIp?: string | null,
  appEnv = 'development'
): Promise<boolean> {
  if (!secret) {
    return appEnv === 'development';
  }
  if (!token) {
    return false;
  }
  const form = new URLSearchParams({ secret, response: token });
  if (remoteIp) form.set('remoteip', remoteIp);

  const resp = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  if (!resp.ok) return false;
  const data = (await resp.json()) as { success?: boolean };
  return Boolean(data.success);
}

/** Constant-time string comparison using Web Crypto subtle digest. */
export async function timingSafeEqualStr(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const ba = new Uint8Array(da);
  const bb = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}
