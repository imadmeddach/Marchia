import { createAuthClient } from '@neon/auth';

const NEON_AUTH_URL =
  import.meta.env.VITE_NEON_AUTH_URL ||
  'https://ep-restless-term-bgezaacp.neonauth.c-9.eu-central-1.aws.neon.tech/neondb/auth';

export const authClient = createAuthClient(NEON_AUTH_URL);

export async function signUpWithNeonAuth(email: string, password: string, name: string): Promise<string> {
  const { data, error } = await authClient.signUp.email({
    email,
    password,
    name: name || email.split('@')[0] || 'Entreprise Marchia',
  });
  if (error) {
    throw new Error(error.message || "Échec de l'inscription Neon Auth");
  }
  const tokenRes = await authClient.token();
  if (tokenRes.error || !tokenRes.data?.token) {
    throw new Error(
      tokenRes.error?.message ||
        (data?.user ? 'Compte créé — vérifiez votre e-mail ou connectez-vous.' : 'Impossible de récupérer le jeton JWT')
    );
  }
  localStorage.setItem('marchia_token', tokenRes.data.token);
  return tokenRes.data.token;
}

export async function signInWithGoogle(callbackPath = '/assistant'): Promise<void> {
  const callbackURL = `${window.location.origin}${callbackPath.startsWith('/') ? callbackPath : `/${callbackPath}`}`;
  const { error } = await authClient.signIn.social({
    provider: 'google',
    callbackURL,
  });
  if (error) {
    throw new Error(error.message || 'Impossible de lancer la connexion Google');
  }
}

export async function signInWithNeonAuth(email: string, password: string): Promise<string> {
  const { error } = await authClient.signIn.email({ email, password });
  if (error) {
    throw new Error(error.message || 'Identifiants invalides');
  }
  const tokenRes = await authClient.token();
  if (tokenRes.error || !tokenRes.data?.token) {
    throw new Error(tokenRes.error?.message || 'Impossible de récupérer le jeton JWT');
  }
  localStorage.setItem('marchia_token', tokenRes.data.token);
  return tokenRes.data.token;
}

function decodeJwtExp(jwt: string): number | null {
  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) return null;
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '='));
    const exp = JSON.parse(json).exp;
    return typeof exp === 'number' ? exp : null;
  } catch {
    return null;
  }
}

function isJwtValid(jwt: string | null): boolean {
  if (!jwt || jwt.startsWith('dev:')) return false;
  const exp = decodeJwtExp(jwt);
  if (!exp) return false;
  return exp * 1000 > Date.now() + 30_000;
}

export function hasRealJwtSession(): boolean {
  return isJwtValid(localStorage.getItem('marchia_token'));
}

export async function ensureFreshJwtToken(forceRefresh = false): Promise<string | null> {
  const stored = localStorage.getItem('marchia_token');
  if (!forceRefresh && isJwtValid(stored)) {
    return stored;
  }

  try {
    const tokenRes = await authClient.token();
    if (tokenRes.data?.token) {
      localStorage.setItem('marchia_token', tokenRes.data.token);
      return tokenRes.data.token;
    }
  } catch {
    // ignore when unauthenticated
  }

  // Clear expired stored JWT so API calls don't fail with stale credentials
  if (stored && !stored.startsWith('dev:') && !isJwtValid(stored)) {
    localStorage.removeItem('marchia_token');
  }

  if (import.meta.env.DEV) {
    const devTok = stored?.startsWith('dev:') ? stored : 'dev:preview-user';
    localStorage.setItem('marchia_token', devTok);
    return devTok;
  }
  return null;
}

export async function signOutNeonAuth(): Promise<void> {
  localStorage.removeItem('marchia_token');
  try {
    await authClient.signOut();
  } catch {
    // ignore
  }
}
