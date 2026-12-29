import { neon } from '@neondatabase/serverless';
import type { AppBindings } from './env';

export function getSql(env: AppBindings) {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL binding is not configured');
  }
  return neon(env.DATABASE_URL);
}
