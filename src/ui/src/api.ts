import { ensureFreshJwtToken } from './auth';
import type {
  AiPreferences,
  AlertRule,
  FacetsResponse,
  Lang,
  NormalScanResponse,
  TelegramLinkTokenResponse,
  TelegramStatus,
  TenderDetailResponse,
  TenderSummary,
  UserProfile,
} from './types';

export const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? 'https://marchia-api.aiberg-startup.workers.dev' : '');

export async function fetchFacets(): Promise<FacetsResponse> {
  const r = await fetch(`${API_BASE}/api/facets`);
  if (!r.ok) throw new Error('Failed to load facets');
  return r.json();
}

export async function fetchTenders(params: Record<string, string | number | boolean | undefined>) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && v !== null) {
      qs.set(k, String(v));
    }
  }
  const r = await authFetch(`/api/tenders?${qs.toString()}`);
  if (r.status === 401) throw new Error('AUTH_REQUIRED');
  if (!r.ok) throw new Error('Failed to load tenders');
  return r.json() as Promise<{
    items: TenderSummary[];
    total: number;
    page: number;
    pageSize: number;
    kpi: {
      open_count: number;
      exclusive_count: number;
      closing_week: number;
      total_estimation_mad: string | number;
    };
  }>;
}

export async function fetchTenderDetail(id: string): Promise<TenderDetailResponse> {
  const r = await authFetch(`/api/tenders/${encodeURIComponent(id)}`);
  if (r.status === 401) throw new Error('AUTH_REQUIRED');
  if (!r.ok) throw new Error('Failed to load tender detail');
  return r.json();
}

export async function downloadTenderDocument(
  tenderId: string,
  docId: number,
  fallbackTitle?: string,
): Promise<void> {
  const path = `/api/tenders/${encodeURIComponent(tenderId)}/documents/${encodeURIComponent(String(docId))}/download`;
  const r = await authFetch(path);
  if (r.status === 401) throw new Error('AUTH_REQUIRED');
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(
      (err as { error?: string }).error || `Impossible de télécharger le document (${r.status})`,
    );
  }

  const blob = await r.blob();
  const disposition = r.headers.get('Content-Disposition') || '';
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const asciiMatch = disposition.match(/filename="?([^";]+)"?/i);
  const rawName = utf8Match?.[1]
    ? decodeURIComponent(utf8Match[1])
    : asciiMatch?.[1] || fallbackTitle || `document-${docId}`;
  const filename = rawName.replace(/[/\\?%*:|"<>]/g, '_').trim() || `document-${docId}`;

  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function fetchResults() {
  const r = await authFetch('/api/results');
  if (r.status === 401) throw new Error('AUTH_REQUIRED');
  if (!r.ok) throw new Error('Failed to load results');
  return r.json() as Promise<{ items: Array<Record<string, unknown>> }>;
}

async function authFetch(path: string, init: RequestInit = {}, required = true): Promise<Response> {
  const token = await ensureFreshJwtToken(false);
  if (!token) {
    if (required) {
      throw new Error('Veuillez vous connecter depuis Compte & Profil.');
    }
    return fetch(`${API_BASE}${path}`, init);
  }

  const first = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...(init.headers as Record<string, string> | undefined), Authorization: `Bearer ${token}` },
  });

  if (first.status === 401) {
    localStorage.removeItem('marchia_token');
    const refreshed = await ensureFreshJwtToken(true);
    if (refreshed) {
      return fetch(`${API_BASE}${path}`, {
        ...init,
        headers: { ...(init.headers as Record<string, string> | undefined), Authorization: `Bearer ${refreshed}` },
      });
    }
  }
  return first;
}

export async function fetchProfile(): Promise<UserProfile | null> {
  const r = await authFetch('/api/profile', {}, false);
  if (r.status === 401) return null;
  if (!r.ok) throw new Error('Failed to load profile');
  const data = (await r.json()) as { profile: UserProfile | null };
  return data.profile;
}

export async function saveProfile(payload: Record<string, unknown>): Promise<UserProfile> {
  const r = await authFetch('/api/profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Failed to save profile');
  }
  const data = (await r.json()) as { profile: UserProfile };
  return data.profile;
}

export async function fetchSaved() {
  const r = await authFetch('/api/saved', {}, false);
  if (r.status === 401) throw new Error('AUTH_REQUIRED');
  if (!r.ok) throw new Error('Failed to load saved');
  const data = (await r.json()) as { items: Array<Record<string, unknown>> };
  return data.items;
}

export type SavedStage = 'to_study' | 'preparing' | 'submitted' | 'awarded' | 'archived';

export async function saveTenderItem(tenderId: string, stage: SavedStage = 'to_study') {
  const r = await authFetch('/api/saved', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tender_id: tenderId, stage }),
  });
  if (!r.ok) throw new Error('Connectez-vous pour suivre un marché');
  return r.json();
}

export async function updateSavedItem(tenderId: string, stage: SavedStage, notes?: string) {
  const r = await authFetch('/api/saved', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tender_id: tenderId,
      stage,
      ...(notes !== undefined ? { notes } : {}),
    }),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Impossible de mettre à jour le suivi');
  }
  return r.json();
}

export async function removeSavedItem(tenderId: string) {
  const r = await authFetch(`/api/saved/${encodeURIComponent(tenderId)}`, {
    method: 'DELETE',
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Impossible de retirer ce marché');
  }
  return r.json();
}

export async function fetchAlerts(): Promise<AlertRule[]> {
  const r = await authFetch('/api/alerts', {}, false);
  if (r.status === 401) throw new Error('AUTH_REQUIRED');
  if (!r.ok) throw new Error('Failed to load alerts');
  const data = (await r.json()) as { items: AlertRule[] };
  return data.items;
}

export async function createAlertRule(payload: Record<string, unknown>): Promise<{ item: AlertRule }> {
  const r = await authFetch('/api/alerts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Impossible de créer cette alerte');
  }
  return r.json();
}

export async function updateAlertRule(
  id: number | string,
  payload: Record<string, unknown>,
): Promise<{ item: AlertRule }> {
  const r = await authFetch(`/api/alerts/${encodeURIComponent(String(id))}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Impossible de modifier cette alerte');
  }
  return r.json();
}

export async function deleteAlertRule(id: number | string) {
  const r = await authFetch(`/api/alerts/${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Impossible de supprimer cette alerte');
  }
  return r.json();
}

export async function fetchTelegramStatus(): Promise<TelegramStatus> {
  const r = await authFetch('/api/telegram/status', {}, false);
  if (r.status === 401) throw new Error('AUTH_REQUIRED');
  if (!r.ok) throw new Error('Impossible de vérifier le statut Telegram');
  return r.json();
}

export async function createTelegramLinkToken(): Promise<TelegramLinkTokenResponse> {
  const r = await authFetch('/api/telegram/link-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Impossible de générer le lien Telegram');
  }
  return r.json();
}

export async function sendTelegramTest(): Promise<{ sent: boolean }> {
  const r = await authFetch('/api/telegram/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || "Impossible d'envoyer le message test");
  }
  return r.json();
}

export async function unlinkTelegram(): Promise<{ unlinked: boolean }> {
  const r = await authFetch('/api/telegram/link', { method: 'DELETE' });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || 'Impossible de délier Telegram');
  }
  return r.json();
}

export async function deleteAccountData() {
  const r = await authFetch('/api/account', { method: 'DELETE' });
  if (!r.ok) throw new Error('Failed to delete account');
  return r.json();
}

export async function fetchAiPreferences(): Promise<{
  has_profile: boolean;
  preferences: AiPreferences;
}> {
  const r = await authFetch('/api/chat/preferences');
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `Session requise (${r.status})`);
  }
  return r.json();
}

export async function saveAiPreferences(prefs: AiPreferences): Promise<AiPreferences> {
  const r = await authFetch('/api/chat/preferences', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(prefs),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `Erreur API (${r.status})`);
  }
  const data = (await r.json()) as { preferences: AiPreferences };
  return data.preferences;
}

export async function runNormalScan(lang: Lang): Promise<NormalScanResponse> {
  const r = await authFetch('/api/chat/normal-scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lang }),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error || `Erreur API (${r.status})`);
  }
  return r.json();
}

export function formatMad(val: string | number | null | undefined, currency = 'MAD'): string {
  if (val === null || val === undefined || val === '') return '—';
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return '—';
  const suffix = currency === 'MAD' ? 'DH' : currency;
  return `${Math.round(num).toLocaleString('fr-FR')} ${suffix}`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function daysCountdown(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const diffDays = Math.ceil((d.getTime() - Date.now()) / 86_400_000);
  if (diffDays < 0) return null;
  return `J-${diffDays}`;
}
