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

export async function ensureFreshJwtToken(): Promise<string | null> {
  const stored = localStorage.getItem('marchia_token');
  // If no JWT or JWT is dev token in prod, try fetching fresh session JWT from Neon Auth cookie
  if (!stored || stored.startsWith('dev:')) {
    try {
      const tokenRes = await authClient.token();
      if (tokenRes.data?.token) {
        localStorage.setItem('marchia_token', tokenRes.data.token);
        return tokenRes.data.token;
      }
    } catch {
      // ignore when unauthenticated
    }
  }
  if (stored && !stored.startsWith('dev:')) {
    return stored;
  }
  if (import.meta.env.DEV) {
    const devTok = stored || 'dev:preview-user';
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
