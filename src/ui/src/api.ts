import type {
  AiPreferences,
  FacetsResponse,
  Lang,
  NormalScanResponse,
  TenderDetailResponse,
  TenderSummary,
  UserProfile,
} from './types';

const API_BASE = import.meta.env.VITE_API_URL || '';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('marchia_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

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
  const r = await fetch(`${API_BASE}/api/tenders?${qs.toString()}`);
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
  const r = await fetch(`${API_BASE}/api/tenders/${encodeURIComponent(id)}`);
  if (!r.ok) throw new Error('Failed to load tender detail');
  return r.json();
}

export async function fetchResults() {
  const r = await fetch(`${API_BASE}/api/results`);
  if (!r.ok) throw new Error('Failed to load results');
  return r.json() as Promise<{ items: Array<Record<string, unknown>> }>;
}

export async function fetchProfile(): Promise<UserProfile | null> {
  const r = await fetch(`${API_BASE}/api/profile`, { headers: getAuthHeaders() });
  if (r.status === 401) return null;
  if (!r.ok) throw new Error('Failed to load profile');
  const data = (await r.json()) as { profile: UserProfile | null };
  return data.profile;
}

export async function saveProfile(payload: Record<string, unknown>): Promise<UserProfile> {
  const r = await fetch(`${API_BASE}/api/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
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
  const r = await fetch(`${API_BASE}/api/saved`, { headers: getAuthHeaders() });
  if (r.status === 401) return [];
  if (!r.ok) throw new Error('Failed to load saved');
  const data = (await r.json()) as { items: Array<Record<string, unknown>> };
  return data.items;
}

export async function saveTenderItem(tenderId: string, stage = 'to_study') {
  const r = await fetch(`${API_BASE}/api/saved`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify({ tender_id: tenderId, stage }),
  });
  if (!r.ok) throw new Error('Connectez-vous pour suivre un marché');
  return r.json();
}

export async function fetchAlerts() {
  const r = await fetch(`${API_BASE}/api/alerts`, { headers: getAuthHeaders() });
  if (r.status === 401) return [];
  if (!r.ok) throw new Error('Failed to load alerts');
  const data = (await r.json()) as { items: Array<Record<string, unknown>> };
  return data.items;
}

export async function createAlertRule(payload: Record<string, unknown>) {
  const r = await fetch(`${API_BASE}/api/alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error('Connectez-vous pour créer une alerte');
  return r.json();
}

export async function deleteAccountData() {
  const r = await fetch(`${API_BASE}/api/account`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  if (!r.ok) throw new Error('Failed to delete account');
  return r.json();
}

export async function fetchAiPreferences(): Promise<{
  has_profile: boolean;
  preferences: AiPreferences;
}> {
  const token = localStorage.getItem('marchia_token') || 'dev:preview-user';
  localStorage.setItem('marchia_token', token);
  const r = await fetch(`${API_BASE}/api/chat/preferences`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.ok) throw new Error(`Erreur API (${r.status})`);
  return r.json();
}

export async function saveAiPreferences(prefs: AiPreferences): Promise<AiPreferences> {
  const token = localStorage.getItem('marchia_token') || 'dev:preview-user';
  localStorage.setItem('marchia_token', token);
  const r = await fetch(`${API_BASE}/api/chat/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
  const token = localStorage.getItem('marchia_token') || 'dev:preview-user';
  localStorage.setItem('marchia_token', token);
  const r = await fetch(`${API_BASE}/api/chat/normal-scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
