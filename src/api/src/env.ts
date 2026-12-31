import type { Ai, R2Bucket } from '@cloudflare/workers-types';

export interface AppBindings {
  DATABASE_URL: string;
  APP_ENV?: string;
  ALLOWED_ORIGIN?: string;
  NEON_AUTH_ISSUER?: string;
  NEON_AUTH_JWKS_URL?: string;
  TURNSTILE_SECRET_KEY?: string;
  GEMINI_API_KEY?: string;
  CF_AI_GATEWAY_URL?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_BOT_USERNAME?: string;
  TELEGRAM_WEBHOOK_SECRET?: string;
  WEB_APP_URL?: string;
  AI?: Ai;
  DCE_BUCKET?: R2Bucket;
}

export interface AppVariables {
  userId?: string;
  userEmail?: string;
}
