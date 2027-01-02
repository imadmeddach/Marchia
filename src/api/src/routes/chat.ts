import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import { getSql } from '../db';
import type { AppBindings, AppVariables } from '../env';
import { requireAuth } from '../security';

export const chatRouter = new Hono<{ Bindings: AppBindings; Variables: AppVariables }>();

chatRouter.use('*', requireAuth);

export const aiPreferencesSchema = z.object({
  include_kinds: z.array(z.enum(['ao', 'bdc'])).min(1).default(['ao', 'bdc']),
  horizon_days: z.number().int().min(7).max(90).default(30),
  min_days_left: z.number().int().min(0).max(30).default(1),
  min_budget_mad: z.number().nonnegative().nullable().optional(),
  max_budget_mad: z.number().nonnegative().nullable().optional(),
  priority_mode: z.enum(['balanced', 'urgency', 'budget', 'exclusive']).default('balanced'),
  include_keywords: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  exclude_keywords: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  preferred_source_codes: z.array(z.string().trim().max(32)).max(25).default([]),
  custom_instructions: z.string().trim().max(600).default(''),
});

export type AiPreferences = z.infer<typeof aiPreferencesSchema>;

const DEFAULT_AI_PREFERENCES: AiPreferences = {
  include_kinds: ['ao', 'bdc'],
  horizon_days: 30,
  min_days_left: 1,
  min_budget_mad: null,
  max_budget_mad: null,
  priority_mode: 'balanced',
  include_keywords: [],
  exclude_keywords: [],
  preferred_source_codes: [],
  custom_instructions: '',
};

const chatRequestSchema = z.object({
  conversation_id: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(1500),
  source_codes: z.array(z.string().trim()).max(20).optional(),
  use_profile: z.boolean().default(true),
  lang: z.enum(['fr', 'ar']).default('fr'),
});

interface ExtractedIntent {
  keywords: string[];
  references: string[];
  sector_codes: string[];
  region_codes: string[];
  source_codes: string[];
  tender_kinds: Array<'ao' | 'bdc'>;
  wants_stats: boolean;
  wants_awards: boolean;
  wants_profile: boolean;
  wants_expired: boolean;
}

const SECTOR_HINTS: Record<string, string[]> = {
  btp: ['btp', 'travaux', 'construction', 'genie civil', 'route', 'batiment', 'portuaire', 'أشغال', 'بناء'],
  it: ['it', 'informatique', 'logiciel', 'cloud', 'reseau', 'cybersecurite', 'telecom', 'معلوميات'],
  energie_eau: ['energie', 'eau', 'electricite', 'solaire', 'طاقة', 'ماء', 'كهرباء'],
  etudes: ['etude', 'audit', 'controle', 'conseil', 'ingenierie', 'دراسات'],
  fournitures: ['fourniture', 'materiel', 'equipement', 'mobilier', 'توريدات'],
  transport: ['transport', 'vehicule', 'logistique', 'نقل'],
  sante: ['sante', 'medical', 'medicament', 'hopital', 'صحة'],
  services: ['nettoyage', 'gardiennage', 'maintenance', 'نظافة', 'حراسة'],
};

const SOURCE_HINTS: Record<string, string[]> = {
  adm: ['adm', 'autoroutes du maroc'],
  onee: ['onee', 'branche electricite', 'branche eau'],
  marsa_maroc: ['marsa', 'marsa maroc'],
  bkam: ['bkam', 'bank al-maghrib', 'bank al maghrib'],
  iam: ['iam', 'maroc telecom', 'itissalat'],
  ram: ['ram', 'royal air maroc'],
  tangermed: ['tanger med', 'tangermed', 'tmsa'],
  pmmp_ao: ['pmmp', 'marchespublics'],
  pmmp_bdc: ['bdc', 'bon de commande', 'bons de commande'],
  redal: ['redal'],
  srm_sm: ['srm', 'souss massa', 'souss-massa'],
  worldbank: ['world bank', 'banque mondiale'],
  ungm: ['ungm', 'nations unies'],
  afdb: ['afdb', 'bad', 'banque africaine'],
  ebrd: ['ebrd', 'berd'],
};

const REGION_HINTS: Record<string, string[]> = {
  CSK: ['casablanca', 'casa', 'el jadida', 'settat', 'jorf lasfar', 'الدار البيضاء'],
  RSK: ['rabat', 'sale', 'kenitra', 'temara', 'الرباط', 'سلا', 'القنيطرة'],
  TTA: ['tanger', 'tetouan', 'tangier', 'al hoceima', 'طنجة', 'تطوان'],
  MSF: ['marrakech', 'safi', 'essaouira', 'مراكش', 'آسفي'],
  FMK: ['fes', 'meknes', 'taza', 'فاس', 'مكناس'],
  SMA: ['agadir', 'souss', 'taroudant', 'أكادير'],
  ORI: ['oujda', 'oriental', 'nador', 'وجدة', 'الناظور'],
};

function normalizeSearchText(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function mergeAiPrefs(raw: unknown): AiPreferences {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AI_PREFERENCES };
  const parsed = aiPreferencesSchema.safeParse(raw);
  return parsed.success ? parsed.data : { ...DEFAULT_AI_PREFERENCES };
}

function fallbackExtractIntent(message: string, sourceOverride?: string[]): ExtractedIntent {
  const norm = normalizeSearchText(message);

  const source_codes = sourceOverride?.length ? [...sourceOverride] : [];
  if (!source_codes.length) {
    for (const [code, hints] of Object.entries(SOURCE_HINTS)) {
      if (
        hints.some((h) =>
          new RegExp(`(^|[^a-z0-9])${h.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}([^a-z0-9]|$)`, 'i').test(norm)
        )
      ) {
        source_codes.push(code);
      }
    }
  }

  const sector_codes: string[] = [];
  for (const [code, hints] of Object.entries(SECTOR_HINTS)) {
    if (hints.some((h) => norm.includes(h))) sector_codes.push(code);
  }

  const region_codes: string[] = [];
  for (const [code, hints] of Object.entries(REGION_HINTS)) {
    if (hints.some((h) => norm.includes(h))) region_codes.push(code);
  }

  const tender_kinds: Array<'ao' | 'bdc'> = [];
  if (/\bbdc\b|bons? de commande/i.test(norm)) tender_kinds.push('bdc');
  if (/\bao\b|appels? d.?offres/i.test(norm)) tender_kinds.push('ao');

  // Detect explicit tender references like 103/26/S, 11/DETVMD/2026, 141/AOO/BKAM/ 2026, 437899
  const rawSlashRefs =
    message.match(/\b(?=[A-Z0-9/\s-]*\d)[A-Z0-9-]{1,12}(?:\s*\/\s*[A-Z0-9-]{1,12}){1,4}\b/gi) ?? [];
  const rawNumRefs = message.match(/\b\d{5,7}\b/g) ?? [];
  const references = [
    ...new Set([...rawSlashRefs, ...rawNumRefs].map((r) => r.replace(/\s+/g, '').toUpperCase()).filter(Boolean)),
  ].slice(0, 4);

  const wants_stats = /\b(combien|nombre|total|statistique|stats|volume|montant total|moyenne|p25|p75|repartition|ce mois)\b/i.test(
    norm
  );
  const wants_awards = /\b(gagnant|attributaire|attribue|resultat|pv|proces[- ]verbal|concurrent|prix gagnant|remporte)\b/i.test(
    norm
  );
  const wants_profile = /\b(mon profil|mes secteurs|pour moi|normal|qui me correspond|mes criteres|ce mois)\b/i.test(
    norm
  );
  const wants_expired = /\b(expire|cloture|clotures|passe|passes|ancien|anciens|historique|archive|2024|2025)\b/i.test(
    norm
  );

  const sourceTokens = new Set(Object.values(SOURCE_HINTS).flatMap((arr) => arr.flatMap((x) => x.split(/\s+/))));
  const stop = new Set([
    'trouve', 'moi', 'les', 'des', 'pour', 'dans', 'avec', 'sans', 'maroc', 'appel', 'appels', 'offre', 'offres',
    'marche', 'marches', 'public', 'publics', 'cette', 'semaine', 'ouvert', 'ouverts', 'ouverte', 'ouvertes',
    'hors', 'pmmp', 'entre', 'plus', 'chercher', 'quels', 'quelles', 'sont', 'donne', 'liste', 'disponible',
    'disponibles', 'voir', 'est', 'quel', 'quelle', 'caution', 'estimation', 'date', 'limite', 'combien',
    'volume', 'mois', 'details', 'detail', 'qui', 'que', 'quoi', 'comment', 'tous', 'tout', 'toutes', 'sur',
    'mes', 'mon', 'moi', 'normal', 'chez', 'ces', 'cet', 'profil', 'profile', 'entreprise', 'societe',
    'criteres', 'critere', 'secteur', 'secteurs', 'region', 'regions', 'correspond', 'correspondant',
    'adaptes', 'adapte', 'actif', 'actifs', 'cours', 'actuellement', 'aujourd', 'hui', 'bon', 'bons', 'commande',
  ]);
  const filterKeywords = (rawList: string[]) =>
    rawList
      .map((w) => normalizeSearchText(String(w)).replace(/[^\w\u0600-\u06FF]+/g, ''))
      .filter((w) => w.length >= 3 && !stop.has(w) && !sourceTokens.has(w))
      .slice(0, 5);

  const keywords = filterKeywords(
    norm
      .replace(/[^\w\u0600-\u06FF]+/g, ' ')
      .split(/\s+/)
  );

  return {
    keywords,
    references,
    sector_codes,
    region_codes,
    source_codes,
    tender_kinds,
    wants_stats,
    wants_awards,
    wants_profile,
    wants_expired,
  };
}

async function runLLMText(
  env: AppBindings,
  systemPrompt: string,
  userPrompt: string,
  opts: { json?: boolean; maxTokens?: number } = {}
): Promise<{ text: string; model: string }> {
  const maxTokens = opts.maxTokens ?? 700;
  if (env.GEMINI_API_KEY) {
    const endpoint =
      env.CF_AI_GATEWAY_URL ||
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent';
    const resp = await fetch(`${endpoint}?key=${encodeURIComponent(env.GEMINI_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: {
          ...(opts.json ? { responseMimeType: 'application/json' } : {}),
          maxOutputTokens: maxTokens,
          temperature: opts.json ? 0 : 0.2,
        },
      }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      return {
        text: data.candidates?.[0]?.content?.parts?.[0]?.text ?? '',
        model: 'gemini-2.5-flash-lite',
      };
    }
  }

  if (env.AI) {
    const model = opts.json
      ? '@cf/meta/llama-3.1-8b-instruct-fp8'
      : '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
    const res = await env.AI.run(model, {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: maxTokens,
      temperature: opts.json ? 0 : 0.2,
    });
    return {
      text: (res as { response?: string }).response ?? '',
      model: opts.json ? 'Llama 3.1 8B' : 'Llama 3.3 70B',
    };
  }

  return { text: '', model: 'Analyse SQL' };
}

async function extractIntentWithLLM(
  env: AppBindings,
  message: string,
  sourceOverride?: string[]
): Promise<ExtractedIntent> {
  const fallback = fallbackExtractIntent(message, sourceOverride);
  if (!env.GEMINI_API_KEY && !env.AI) {
    return fallback;
  }

  const systemPrompt =
    'Extract Moroccan public procurement search intent (user writes mainly in French) as compact JSON only with keys: ' +
    'keywords (string[], max 5 meaningful content terms — omit source names or stopwords), ' +
    'references (string[]), ' +
    'sector_codes (subset of btp,it,energie_eau,etudes,fournitures,transport,sante,services), ' +
    'region_codes (subset of TTA,ORI,FMK,RSK,BMK,CSK,MSF,DTF,SMA,GON,LSH,DOD), ' +
    'source_codes (subset of pmmp_ao,pmmp_bdc,marsa_maroc,bkam,iam,ram,tangermed,onee,adm,redal,srm_sm,worldbank,ungm,afdb,ebrd), ' +
    'tender_kinds (subset of ao,bdc), wants_stats (boolean), wants_awards (boolean), wants_profile (boolean).';

  try {
    const { text: rawJson } = await runLLMText(env, systemPrompt, `User: ${message}`, { json: true, maxTokens: 240 });
    const match = rawJson.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]) as Partial<ExtractedIntent>;
      const stopMeta = new Set([
        'profil', 'profile', 'entreprise', 'societe', 'marche', 'marches', 'appel', 'appels', 'offre', 'offres',
        'ouvert', 'ouverts', 'mois', 'actifs', 'cours', 'criteres', 'maroc', 'public', 'publics', 'bon', 'commande',
      ]);
      const cleanedLlmKw = Array.isArray(parsed.keywords)
        ? parsed.keywords
            .map((w) => normalizeSearchText(String(w)).trim())
            .filter((w) => w.length >= 3 && !stopMeta.has(w))
            .slice(0, 5)
        : [];
      return {
        keywords: cleanedLlmKw.length ? cleanedLlmKw : fallback.keywords,
        references:
          Array.isArray(parsed.references) && parsed.references.length ? parsed.references : fallback.references,
        sector_codes:
          Array.isArray(parsed.sector_codes) && parsed.sector_codes.length
            ? parsed.sector_codes
            : fallback.sector_codes,
        region_codes:
          Array.isArray(parsed.region_codes) && parsed.region_codes.length
            ? parsed.region_codes
            : fallback.region_codes,
        source_codes: sourceOverride?.length
          ? sourceOverride
          : Array.isArray(parsed.source_codes) && parsed.source_codes.length
          ? parsed.source_codes
          : fallback.source_codes,
        tender_kinds:
          Array.isArray(parsed.tender_kinds) && parsed.tender_kinds.length
            ? (parsed.tender_kinds.filter((k) => k === 'ao' || k === 'bdc') as Array<'ao' | 'bdc'>)
            : fallback.tender_kinds,
        wants_stats: Boolean(parsed.wants_stats ?? fallback.wants_stats),
        wants_awards: Boolean(parsed.wants_awards ?? fallback.wants_awards),
        wants_profile: Boolean(parsed.wants_profile ?? fallback.wants_profile),
        wants_expired: fallback.wants_expired,
      };
    }
  } catch {
    // Fall back cleanly to deterministic extractor
  }
  return fallback;
}

function formatMadSimple(val: unknown): string {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return 'N/C';
  return `${Math.round(num).toLocaleString('fr-FR')} DH`;
}

/** GET /api/chat/preferences — load user's AI settings & Normal scan preferences */
chatRouter.get('/preferences', async (c) => {
  const userId = c.get('userId')!;
  const sql = getSql(c.env);
  const rows = await sql`
    SELECT company_name, sector_ids, region_ids, source_codes, tender_kinds, min_budget_mad, max_budget_mad, ai_preferences
    FROM user_profiles
    WHERE user_id = ${userId}
    LIMIT 1
  `;
  const row = rows[0] as Record<string, unknown> | undefined;
  const prefs = mergeAiPrefs(row?.ai_preferences);
  if (prefs.min_budget_mad === null && row?.min_budget_mad !== null && row?.min_budget_mad !== undefined) {
    prefs.min_budget_mad = Number(row.min_budget_mad);
  }
  if (prefs.max_budget_mad === null && row?.max_budget_mad !== null && row?.max_budget_mad !== undefined) {
    prefs.max_budget_mad = Number(row.max_budget_mad);
  }
  return c.json({
    has_profile: Boolean(row),
    profile_summary: row
      ? {
          company_name: row.company_name ?? null,
          sector_ids: row.sector_ids ?? [],
          region_ids: row.region_ids ?? [],
          source_codes: row.source_codes ?? [],
        }
      : null,
    preferences: prefs,
  });
});

/** PUT /api/chat/preferences — persist dedicated AI preferences page */
chatRouter.put('/preferences', async (c) => {
  const userId = c.get('userId')!;
  const body = await c.req.json().catch(() => null);
  const parsed = aiPreferencesSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Paramètres IA invalides', details: parsed.error.flatten() }, 400);
  }
  const prefs = parsed.data;
  const sql = getSql(c.env);
  const rows = await sql`
    INSERT INTO user_profiles (
      user_id, tender_kinds, min_budget_mad, max_budget_mad, ai_preferences, consent_law_0908, consent_at
    ) VALUES (
      ${userId}, ${prefs.include_kinds}, ${prefs.min_budget_mad ?? null}, ${prefs.max_budget_mad ?? null},
      ${JSON.stringify(prefs)}::jsonb, TRUE, NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      tender_kinds = EXCLUDED.tender_kinds,
      min_budget_mad = EXCLUDED.min_budget_mad,
      max_budget_mad = EXCLUDED.max_budget_mad,
      ai_preferences = EXCLUDED.ai_preferences,
      updated_at = NOW()
    RETURNING ai_preferences
  `;
  return c.json({ preferences: mergeAiPrefs(rows[0]?.ai_preferences) });
});

/** POST /api/chat/normal-scan — "Normal" feature: monthly priority scan over all AO & BDC matching user profile + AI prefs */
chatRouter.post('/normal-scan', async (c) => {
  const userId = c.get('userId')!;
  const sql = getSql(c.env);

  const profileRows = await sql`
    SELECT company_name, preferred_lang, sector_ids, region_ids, source_codes, tender_kinds,
           min_budget_mad, max_budget_mad, ai_preferences
    FROM user_profiles
    WHERE user_id = ${userId}
    LIMIT 1
  `;
  const profile = profileRows[0] as Record<string, unknown> | undefined;
  const prefs = mergeAiPrefs(profile?.ai_preferences);

  const body = (await c.req.json().catch(() => ({}))) as { lang?: 'fr' | 'ar' };
  const lang = body?.lang === 'ar' || profile?.preferred_lang === 'ar' ? 'ar' : 'fr';

  const sectorIds = Array.isArray(profile?.sector_ids) ? (profile.sector_ids as number[]) : [];
  const regionIds = Array.isArray(profile?.region_ids) ? (profile.region_ids as number[]) : [];
  const preferredSources =
    prefs.preferred_source_codes.length > 0
      ? prefs.preferred_source_codes
      : Array.isArray(profile?.source_codes)
      ? (profile.source_codes as string[])
      : [];

  const minBudget = prefs.min_budget_mad ?? (profile?.min_budget_mad ? Number(profile.min_budget_mad) : null);
  const maxBudget = prefs.max_budget_mad ?? (profile?.max_budget_mad ? Number(profile.max_budget_mad) : null);

  // Scan up to 250 active AO & BDC tenders closing within the configured monthly horizon
  const candidates = (await sql.query(
    `
    SELECT
      t.id, t.reference, t.title, t.title_norm, t.tender_kind, t.procedure_type,
      t.buyer_name, t.location_raw, t.deadline_at, t.estimation_mad, t.caution_mad,
      t.currency, t.status, t.source_url, t.lots_count, t.region_id,
      src.code AS primary_source_code, src.name AS primary_source_name, src.overlap_mode,
      r.code AS region_code, r.name_fr AS region_name_fr, r.name_ar AS region_name_ar,
      COALESCE(
        (SELECT array_agg(DISTINCT ts.sector_id) FROM tender_sectors ts WHERE ts.tender_id = t.id),
        '{}'::int[]
      ) AS tender_sector_ids,
      COALESCE(
        (SELECT json_agg(json_build_object('code', sec.code, 'name_fr', sec.name_fr, 'name_ar', sec.name_ar))
         FROM tender_sectors ts JOIN sectors sec ON sec.id = ts.sector_id WHERE ts.tender_id = t.id),
        '[]'::json
      ) AS sectors,
      (SELECT COUNT(*)::int FROM tender_documents d WHERE d.tender_id = t.id) AS docs_count
    FROM tenders t
    JOIN sources src ON src.id = t.source_id
    LEFT JOIN regions r ON r.id = t.region_id
    WHERE t.status IN ('open', 'modified')
      AND t.tender_kind = ANY($1::text[])
      AND t.deadline_at IS NOT NULL
      AND t.deadline_at >= GREATEST(NOW(), NOW() + ($2::int * INTERVAL '1 day'))
      AND t.deadline_at <= NOW() + ($3::int * INTERVAL '1 day')
    ORDER BY ((t.estimation_mad IS NOT NULL OR t.caution_mad IS NOT NULL)::int) DESC, t.deadline_at ASC, t.updated_at DESC
    LIMIT 250
    `,
    [prefs.include_kinds, prefs.min_days_left, prefs.horizon_days]
  )) as Array<Record<string, unknown>>;

  const excludeNorm = prefs.exclude_keywords.map(normalizeSearchText);
  const includeNorm = prefs.include_keywords.map(normalizeSearchText);
  const sectorSet = new Set(sectorIds);
  const regionSet = new Set(regionIds);
  const sourceSet = new Set(preferredSources);

  const scored: Array<Record<string, unknown>> = [];

  for (const row of candidates) {
    const titleNorm = String(row.title_norm || '');
    if (excludeNorm.some((kw) => kw && titleNorm.includes(kw))) {
      continue;
    }

    let score = 20;
    const reasons: string[] = [];
    const rowSectors = Array.isArray(row.tender_sector_ids) ? (row.tender_sector_ids as number[]) : [];
    const matchedSector = sectorSet.size > 0 && rowSectors.some((sid) => sectorSet.has(sid));

    if (matchedSector) {
      score += 35;
      reasons.push(lang === 'ar' ? 'يطابق قطاع نشاطك' : 'Secteur compatible');
    } else if (sectorSet.size === 0) {
      score += 10;
    }

    if (regionSet.size > 0 && row.region_id && regionSet.has(Number(row.region_id))) {
      score += 18;
      reasons.push(lang === 'ar' ? 'في جهتك المفضلة' : `Région ${row.region_name_fr || ''}`.trim());
    }

    const srcCode = String(row.primary_source_code || '');
    if (sourceSet.size > 0 && sourceSet.has(srcCode)) {
      score += 14;
      reasons.push(`Portail ${row.primary_source_name}`);
    }

    if (row.overlap_mode === 'exclusive') {
      score += prefs.priority_mode === 'exclusive' ? 20 : 6;
      if (prefs.priority_mode === 'exclusive') reasons.push('Exclusif hors PMMP');
    }

    const kwHits = includeNorm.filter((kw) => kw && titleNorm.includes(kw));
    if (kwHits.length) {
      score += Math.min(20, kwHits.length * 10);
      reasons.push(`Mots-clés: ${kwHits.join(', ')}`);
    }

    const est = row.estimation_mad ? Number(row.estimation_mad) : null;
    if (est !== null && est > 0) {
      if (minBudget !== null && est < minBudget) score -= 25;
      else if (maxBudget !== null && est > maxBudget) score -= 25;
      else if (minBudget !== null || maxBudget !== null) {
        score += 12;
        reasons.push('Budget dans votre fourchette');
      }
      if (prefs.priority_mode === 'budget' && est >= 500_000) {
        score += 15;
      }
    }

    let daysLeft: number | null = null;
    if (row.deadline_at) {
      daysLeft = Math.ceil((new Date(String(row.deadline_at)).getTime() - Date.now()) / 86_400_000);
      if (daysLeft <= 7) {
        score += prefs.priority_mode === 'urgency' ? 26 : 16;
        reasons.push(`Urgence J-${Math.max(0, daysLeft)}`);
      } else if (daysLeft <= 15) {
        score += prefs.priority_mode === 'urgency' ? 16 : 9;
      }
    }

    // Drop completely irrelevant items if user configured sectors/keywords and neither matched
    if ((sectorSet.size > 0 || includeNorm.length > 0) && !matchedSector && kwHits.length === 0 && !sourceSet.has(srcCode)) {
      if (score < 32) continue;
    }

    const clamped = Math.max(0, Math.min(100, score));
    const priority_tier = clamped >= 70 ? 'Haute' : clamped >= 45 ? 'Moyenne' : 'Veille';

    scored.push({
      ...row,
      priority_score: clamped,
      priority_tier,
      days_left: daysLeft,
      match_reasons: reasons.length ? reasons : [row.tender_kind === 'bdc' ? 'BDC du mois' : 'AO du mois'],
    });
  }

  scored.sort((a, b) => Number(b.priority_score) - Number(a.priority_score));
  const topItems = scored.slice(0, 25);

  const aoCount = topItems.filter((x) => x.tender_kind === 'ao').length;
  const bdcCount = topItems.filter((x) => x.tender_kind === 'bdc').length;

  let summaryText =
    lang === 'ar'
      ? `تم فحص صفقات الشهر (${prefs.horizon_days} يوماً): تم ترتيب ${topItems.length} فرصة ذات أولوية (${aoCount} طلبات عروض و ${bdcCount} سندات طلب).`
      : `Scan Normal (${prefs.horizon_days} jours) : ${topItems.length} opportunités classées par priorité (${aoCount} AO · ${bdcCount} BDC) selon votre profil et vos paramètres IA.`;

  if (topItems.length > 0 && (c.env.GEMINI_API_KEY || c.env.AI)) {
    try {
      const compactTop = topItems.slice(0, 8).map((it) => ({
        ref: it.reference,
        kind: it.tender_kind,
        source: it.primary_source_name,
        title: it.title,
        score: it.priority_score,
        tier: it.priority_tier,
        deadline: it.deadline_at,
        estimation_mad: it.estimation_mad,
        reasons: it.match_reasons,
      }));
      const { text: llmBrief } = await runLLMText(
        c.env,
        lang === 'ar'
          ? 'أنت مساعد استراتيجي للصفقات العمومية بالمغرب. لخص الأولويات بدقة من المعطيات فقط دون اختلاق أي أرقام.'
          : "Tu es l'assistant stratégique Marchia. Résume en français (4-5 lignes max) les priorités de ce mois à partir uniquement des données fournies, en respectant les consignes utilisateur.",
        `Consignes IA utilisateur: ${prefs.custom_instructions || 'Aucune'}\nMode de priorité: ${prefs.priority_mode}\nTop résultats:\n${JSON.stringify(compactTop)}`,
        { maxTokens: 320 }
      );
      if (llmBrief.trim()) {
        summaryText = llmBrief.trim();
      }
    } catch {
      // keep deterministic summary
    }
  }

  return c.json({
    summary: summaryText,
    horizon_days: prefs.horizon_days,
    total_scanned: candidates.length,
    matched_count: scored.length,
    ao_count: aoCount,
    bdc_count: bdcCount,
    preferences: prefs,
    items: topItems,
  });
});

chatRouter.get('/conversations', async (c) => {
  const userId = c.get('userId')!;
  const sql = getSql(c.env);
  const items = await sql`
    SELECT id, title, updated_at
    FROM ai_conversations
    WHERE user_id = ${userId}
    ORDER BY updated_at DESC
    LIMIT 30
  `;
  return c.json({ items });
});

chatRouter.get('/conversations/:id', async (c) => {
  const userId = c.get('userId')!;
  const convId = c.req.param('id');
  if (!/^[0-9a-f-]{36}$/i.test(convId)) {
    return c.json({ error: 'Invalid conversation UUID' }, 400);
  }
  const sql = getSql(c.env);
  const conv = await sql`SELECT id, title FROM ai_conversations WHERE id = ${convId}::uuid AND user_id = ${userId} LIMIT 1`;
  if (!conv.length) return c.json({ error: 'Conversation not found' }, 404);
  const messages = (await sql`
    SELECT id, role, content, cited_tender_ids, created_at
    FROM ai_messages
    WHERE conversation_id = ${convId}::uuid
    ORDER BY id ASC
  `) as Array<{
    id: number;
    role: 'user' | 'assistant';
    content: string;
    cited_tender_ids?: string[] | null;
    created_at: string;
  }>;

  const allCitedIds = Array.from(
    new Set(messages.flatMap((m) => (Array.isArray(m.cited_tender_ids) ? m.cited_tender_ids : [])))
  );
  const tendersById: Record<string, Record<string, unknown>> = {};
  if (allCitedIds.length > 0) {
    const tRows = (await sql.query(
      `
      SELECT t.id, t.reference, t.title, t.tender_kind, t.procedure_type, t.buyer_name, t.location_raw,
             t.deadline_at, t.estimation_mad, t.caution_mad, t.lots_count,
             t.currency, t.status, t.source_url, src.code AS primary_source_code, src.name AS primary_source_name,
             r.name_fr AS region_name_fr
      FROM tenders t
      JOIN sources src ON src.id = t.source_id
      LEFT JOIN regions r ON r.id = t.region_id
      WHERE t.id = ANY($1::uuid[])
      `,
      [allCitedIds]
    )) as Array<Record<string, unknown>>;
    for (const tr of tRows) {
      tendersById[String(tr.id)] = tr;
    }
  }

  const hydratedMessages = messages.map((m) => ({
    ...m,
    tenders: Array.isArray(m.cited_tender_ids)
      ? m.cited_tender_ids.map((id) => tendersById[String(id)]).filter(Boolean)
      : [],
  }));

  return c.json({ conversation: conv[0], messages: hydratedMessages });
});

chatRouter.patch('/conversations/:id', async (c) => {
  const userId = c.get('userId')!;
  const convId = c.req.param('id');
  if (!/^[0-9a-f-]{36}$/i.test(convId)) {
    return c.json({ error: 'Invalid conversation UUID' }, 400);
  }
  const body = (await c.req.json().catch(() => null)) as { title?: unknown } | null;
  const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 120) : '';
  if (!title) {
    return c.json({ error: 'Titre invalide' }, 400);
  }
  const sql = getSql(c.env);
  const updated = await sql`
    UPDATE ai_conversations
    SET title = ${title}, updated_at = NOW()
    WHERE id = ${convId}::uuid AND user_id = ${userId}
    RETURNING id, title, updated_at
  `;
  if (!updated.length) return c.json({ error: 'Conversation not found' }, 404);
  return c.json({ conversation: updated[0] });
});

chatRouter.delete('/conversations/:id', async (c) => {
  const userId = c.get('userId')!;
  const convId = c.req.param('id');
  if (!/^[0-9a-f-]{36}$/i.test(convId)) {
    return c.json({ error: 'Invalid conversation UUID' }, 400);
  }
  const sql = getSql(c.env);
  const deleted = await sql`
    DELETE FROM ai_conversations
    WHERE id = ${convId}::uuid AND user_id = ${userId}
    RETURNING id
  `;
  if (!deleted.length) return c.json({ error: 'Conversation not found' }, 404);
  return c.json({ deleted: true, id: convId });
});

chatRouter.post('/', async (c) => {
  const userId = c.get('userId')!;
  const parsed = chatRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid chat payload' }, 400);
  }

  const { conversation_id, message, source_codes, use_profile, lang } = parsed.data;
  const sql = getSql(c.env);

  // Enforce 20 messages/day free quota per user
  const quotaRows = await sql`
    SELECT COUNT(*)::int AS used
    FROM ai_messages m
    JOIN ai_conversations conv ON conv.id = m.conversation_id
    WHERE conv.user_id = ${userId}
      AND m.role = 'user'
      AND m.created_at > NOW() - INTERVAL '24 hours'
  `;
  const used = (quotaRows[0] as { used: number })?.used ?? 0;
  if (used >= 20) {
    return c.json({ error: 'Quota journalier atteint (20 messages / 24h)' }, 429);
  }

  let convId = conversation_id;
  if (convId) {
    const owned = await sql`
      SELECT id FROM ai_conversations WHERE id = ${convId}::uuid AND user_id = ${userId} LIMIT 1
    `;
    if (!owned.length) {
      return c.json({ error: 'Conversation introuvable' }, 404);
    }
  } else {
    const created = await sql`
      INSERT INTO ai_conversations (user_id, title)
      VALUES (${userId}, ${message.slice(0, 80)})
      RETURNING id
    `;
    convId = (created[0] as { id: string }).id;
  }

  await sql`
    INSERT INTO ai_messages (conversation_id, role, content)
    VALUES (${convId}::uuid, 'user', ${message})
  `;

  return streamSSE(c, async (stream) => {
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const ensurePhaseMin = async (phaseStart: number, minMs: number) => {
      const rem = minMs - (Date.now() - phaseStart);
      if (rem > 20) await sleep(rem);
    };

    const emitStep = async (
      id: string,
      status: 'pending' | 'in_progress' | 'done',
      title: string,
      detail: string
    ) => {
      await stream.writeSSE({
        data: JSON.stringify({ type: 'step', id, status, title, detail }),
      });
    };

    await stream.writeSSE({
      data: JSON.stringify({ type: 'meta', conversation_id: convId }),
    });

    // Step 1: Load User Profile & AI Preferences
    const p1Start = Date.now();
    await emitStep(
      'profile',
      'in_progress',
      'Lecture du profil & critères',
      use_profile ? 'Chargement de vos secteurs, régions et exclusions...' : 'Mode catalogue global...'
    );

    const profileRows = await sql`
      SELECT company_name, sector_ids, region_ids, source_codes, min_budget_mad, max_budget_mad, ai_preferences
      FROM user_profiles
      WHERE user_id = ${userId}
      LIMIT 1
    `;
    const profile = profileRows[0] as Record<string, unknown> | undefined;
    const aiPrefs = mergeAiPrefs(profile?.ai_preferences);
    const profSectors = Array.isArray(profile?.sector_ids) ? (profile.sector_ids as number[]) : [];
    const profRegions = Array.isArray(profile?.region_ids) ? (profile.region_ids as number[]) : [];
    const profSources =
      aiPrefs.preferred_source_codes.length > 0
        ? aiPrefs.preferred_source_codes
        : Array.isArray(profile?.source_codes)
        ? (profile.source_codes as string[])
        : [];
    const applyProfile = Boolean(use_profile && (profSectors.length || profRegions.length || profSources.length || aiPrefs.exclude_keywords.length));
    await ensurePhaseMin(p1Start, 600);

    await emitStep(
      'profile',
      'done',
      'Lecture du profil & critères',
      applyProfile
        ? `${profile?.company_name || 'Profil'} · ${profSectors.length} secteur(s) · ${profRegions.length} région(s)`
        : 'Catalogue unifié complet'
    );

    // Step 2: Analyze Intent + Match 64 Hierarchical Sectors
    const p2Start = Date.now();
    await emitStep(
      'intent',
      'in_progress',
      'Analyse des domaines & portails',
      'Identification des secteurs, régions et mots-clés...'
    );

    const intent = await extractIntentWithLLM(c.env, message, source_codes);
    const normMsg = ` ${normalizeSearchText(message)} `;
    const childSectors = (await sql`
      SELECT code, name_fr, keywords
      FROM sectors
      WHERE parent_id IS NOT NULL
    `) as Array<{ code: string; name_fr: string; keywords: unknown }>;

    const matchedChildCodes: string[] = [];
    for (const cs of childSectors) {
      const kws = Array.isArray(cs.keywords) ? (cs.keywords as string[]) : [];
      const hit = kws.some((k) => {
        const nk = normalizeSearchText(String(k));
        return nk.length >= 4 && normMsg.includes(` ${nk} `);
      });
      if (hit) matchedChildCodes.push(cs.code);
    }
    if (matchedChildCodes.length > 0) {
      intent.sector_codes = [...new Set([...matchedChildCodes, ...intent.sector_codes])].slice(0, 8);
    }

    const intentParts: string[] = [];
    if (intent.source_codes.length) intentParts.push(`Portails: ${intent.source_codes.join(', ')}`);
    if (intent.sector_codes.length) intentParts.push(`Secteurs: ${intent.sector_codes.slice(0, 3).join(', ')}`);
    if (intent.region_codes.length) intentParts.push(`Régions: ${intent.region_codes.join(', ')}`);
    if (intent.keywords.length) intentParts.push(`Termes: ${intent.keywords.join(', ')}`);

    await ensurePhaseMin(p2Start, 750);
    await emitStep(
      'intent',
      'done',
      'Analyse des domaines & portails',
      intentParts.length ? intentParts.join(' · ') : 'Recherche multi-sources ciblée'
    );

    // Step 3: Grounded Search over Tenders, Documents & Awards
    const p3Start = Date.now();
    await emitStep(
      'search',
      'in_progress',
      'Recherche approfondie des marchés',
      'Vérification des échéances actives, cautions et estimations...'
    );

    const NO_DEADLINE_PORTALS = new Set(['srm_sm', 'afdb']);
    const targetsUndatedPortal = intent.source_codes.some((sc) => NO_DEADLINE_PORTALS.has(sc));
    const allowPast = intent.wants_awards || intent.wants_expired || intent.references.length > 0;

    const buildQuery = (withProfileScope: boolean) => {
      const params: unknown[] = [];
      const conds: string[] = [`t.status != 'cancelled'`];

      if (!allowPast) {
        conds.push(`t.status IN ('open', 'modified')`);
        if (targetsUndatedPortal) {
          conds.push(
            `(t.deadline_at >= NOW() OR (t.deadline_at IS NULL AND t.title_norm NOT LIKE '%annulation%' AND (t.published_at IS NULL OR t.published_at >= NOW() - INTERVAL '45 days')))`
          );
        } else {
          // Strict freshness rule: never return tenders whose deadline is before the prompt moment
          conds.push(`t.deadline_at IS NOT NULL AND t.deadline_at >= NOW()`);
        }
      }

      if (intent.references.length) {
        const cleanRefs = intent.references
          .map((r) => String(r).replace(/\s+/g, '').toUpperCase())
          .filter(Boolean);
        if (cleanRefs.length) {
          params.push(cleanRefs);
          conds.push(`REPLACE(UPPER(t.reference), ' ', '') = ANY($${params.length}::text[])`);
        }
      } else {
        if (intent.source_codes.length) {
          params.push(intent.source_codes);
          conds.push(`src.code = ANY($${params.length}::text[])`);
        } else if (withProfileScope && profSources.length) {
          params.push(profSources);
          conds.push(`src.code = ANY($${params.length}::text[])`);
        }

        if (intent.tender_kinds.length) {
          params.push(intent.tender_kinds);
          conds.push(`t.tender_kind = ANY($${params.length}::text[])`);
        } else if (withProfileScope && aiPrefs.include_kinds.length && aiPrefs.include_kinds.length < 2) {
          params.push(aiPrefs.include_kinds);
          conds.push(`t.tender_kind = ANY($${params.length}::text[])`);
        }

        if (intent.region_codes.length) {
          params.push(intent.region_codes);
          conds.push(`r.code = ANY($${params.length}::text[])`);
        } else if (withProfileScope && profRegions.length) {
          params.push(profRegions);
          conds.push(`t.region_id = ANY($${params.length}::int[])`);
        }

        if (intent.sector_codes.length) {
          params.push(intent.sector_codes);
          conds.push(`EXISTS (
            SELECT 1 FROM tender_sectors ts
            JOIN sectors sec ON sec.id = ts.sector_id
            LEFT JOIN sectors psec ON psec.id = sec.parent_id
            WHERE ts.tender_id = t.id AND (sec.code = ANY($${params.length}::text[]) OR psec.code = ANY($${params.length}::text[]))
          )`);
        } else if (withProfileScope && profSectors.length) {
          params.push(profSectors);
          conds.push(`EXISTS (
            SELECT 1 FROM tender_sectors ts WHERE ts.tender_id = t.id AND ts.sector_id = ANY($${params.length}::int[])
          )`);
        }

        if (intent.keywords.length) {
          const kwConds = intent.keywords.map((kw) => {
            params.push(`%${kw}%`);
            const pRef = `$${params.length}`;
            return `(t.title_norm ILIKE ${pRef} OR COALESCE(t.extra_json->>'raw_card_excerpt','') ILIKE ${pRef} OR COALESCE(t.extra_json->>'visite_lieux','') ILIKE ${pRef} OR COALESCE(t.extra_json->>'qualification','') ILIKE ${pRef} OR COALESCE(t.extra_json->>'dce_summary','') ILIKE ${pRef} OR COALESCE(t.buyer_name,'') ILIKE ${pRef} OR EXISTS (SELECT 1 FROM tender_doc_chunks c JOIN tender_documents d ON d.id = c.document_id WHERE d.tender_id = t.id AND c.content ILIKE ${pRef}))`;
          });
          conds.push(`(${kwConds.join(' OR ')})`);
        }

        if (withProfileScope && aiPrefs.exclude_keywords.length) {
          for (const ex of aiPrefs.exclude_keywords) {
            const nex = normalizeSearchText(ex);
            if (nex) {
              params.push(`%${nex}%`);
              conds.push(`t.title_norm NOT ILIKE $${params.length}`);
            }
          }
        }
      }
      return { params, conds };
    };

    let broadenedFromProfile = false;
    let { params, conds } = buildQuery(applyProfile);
    const bdcOnly = intent.tender_kinds.length === 1 && intent.tender_kinds[0] === 'bdc';
    const buildOrderExpr = (kwScoreTerms: string[]) => {
      const kwPrefix = kwScoreTerms.length ? `(${kwScoreTerms.join(' + ')}) DESC, ` : '';
      return allowPast
        ? `${kwPrefix}${intent.wants_awards ? "(t.status = 'awarded') DESC," : ''} (t.deadline_at IS NULL) ASC, t.deadline_at DESC NULLS LAST, t.updated_at DESC`
        : bdcOnly
        ? `${kwPrefix}(t.deadline_at IS NULL) ASC, t.deadline_at ASC NULLS LAST, t.updated_at DESC`
        : targetsUndatedPortal
        ? `${kwPrefix}(t.tender_kind = 'ao')::int DESC, (t.deadline_at IS NULL) ASC, t.deadline_at ASC NULLS LAST, t.updated_at DESC`
        : `${kwPrefix}(t.tender_kind = 'ao')::int DESC, ((t.estimation_mad IS NOT NULL OR t.caution_mad IS NOT NULL)::int) DESC, t.deadline_at ASC, t.updated_at DESC`;
    };

    const runSearch = async (p: unknown[], cnd: string[]) => {
      const pCopy = [...p];
      const kwScoreTerms = intent.keywords.map((kw) => {
        pCopy.push(`%${kw}%`);
        const pRef = `$${pCopy.length}`;
        return `(t.title_norm ILIKE ${pRef} OR COALESCE(t.extra_json->>'visite_lieux','') ILIKE ${pRef} OR EXISTS (SELECT 1 FROM tender_doc_chunks c JOIN tender_documents d ON d.id = c.document_id WHERE d.tender_id = t.id AND c.content ILIKE ${pRef}))::int`;
      });
      return (await sql.query(
        `
        SELECT t.id, t.reference, t.title, t.tender_kind, t.procedure_type, t.buyer_name, t.location_raw,
               t.deadline_at, t.estimation_mad, t.caution_mad, t.lots_count, t.extra_json,
               t.currency, t.status, t.source_url, src.code AS primary_source_code, src.name AS primary_source_name,
               src.overlap_mode, r.name_fr AS region_name_fr
        FROM tenders t
        JOIN sources src ON src.id = t.source_id
        LEFT JOIN regions r ON r.id = t.region_id
        WHERE ${cnd.join(' AND ')}
        ORDER BY ${buildOrderExpr(kwScoreTerms)}
        LIMIT 6
        `,
        pCopy
      )) as Array<Record<string, unknown>>;
    };

    let matchedTenders = await runSearch(params, conds);
    if (matchedTenders.length === 0 && applyProfile) {
      broadenedFromProfile = true;
      ({ params, conds } = buildQuery(false));
      matchedTenders = await runSearch(params, conds);
    }

    const citedIds = matchedTenders.map((t) => String(t.id));
    const kwPatterns = intent.keywords.map((kw) => `%${kw}%`);

    const [docsRows, docChunksRows, offersRows, statsRows] = await Promise.all([
      citedIds.length
        ? sql.query(
            `SELECT tender_id, doc_type, title, source_url FROM tender_documents WHERE tender_id = ANY($1::uuid[]) LIMIT 15`,
            [citedIds]
          )
        : Promise.resolve([]),
      citedIds.length
        ? sql.query(
            `SELECT d.tender_id, d.doc_type, d.title AS doc_title, c.page_no, c.chunk_index,
                    LEFT(c.content, 900) AS content
             FROM tender_doc_chunks c
             JOIN tender_documents d ON d.id = c.document_id
             WHERE d.tender_id = ANY($1::uuid[])
               AND (
                 c.chunk_index <= 1
                 OR (cardinality($2::text[]) > 0 AND c.content ILIKE ANY($2::text[]))
               )
             ORDER BY
               CASE WHEN (cardinality($2::text[]) > 0 AND c.content ILIKE ANY($2::text[])) THEN 0 ELSE 1 END,
               c.chunk_index ASC,
               c.page_no ASC NULLS LAST
             LIMIT 6`,
            [citedIds, kwPatterns]
          )
        : Promise.resolve([]),
      citedIds.length || intent.wants_awards
        ? sql.query(
            `SELECT o.tender_id, t.reference, t.title, o.bidder_name, o.offre_apres_mad, o.is_winner, o.award_date
             FROM tender_offers o
             JOIN tenders t ON t.id = o.tender_id
             ${citedIds.length && !intent.wants_awards ? 'WHERE o.tender_id = ANY($1::uuid[])' : ''}
             ORDER BY o.award_date DESC NULLS LAST, o.id DESC
             LIMIT 8`,
            citedIds.length && !intent.wants_awards ? [citedIds] : []
          )
        : Promise.resolve([]),
      intent.wants_stats || matchedTenders.length > 0
        ? sql.query(
            `SELECT COUNT(*)::int AS matching_total,
                    COUNT(*) FILTER (WHERE t.deadline_at BETWEEN NOW() AND NOW() + INTERVAL '30 days')::int AS closing_30d,
                    COALESCE(SUM(t.estimation_mad), 0)::numeric AS total_estimation_mad
             FROM tenders t
             JOIN sources src ON src.id = t.source_id
             LEFT JOIN regions r ON r.id = t.region_id
             WHERE ${conds.join(' AND ')}`,
            params
          )
        : Promise.resolve([]),
    ]);

    const statsSummary = (statsRows as Array<Record<string, unknown>>)[0] ?? null;
    await ensurePhaseMin(p3Start, 950);
    await emitStep(
      'search',
      'done',
      'Recherche approfondie des marchés',
      `${statsSummary?.matching_total ?? matchedTenders.length} dossier(s) actifs · ${(docsRows as unknown[]).length} pièce(s)`
    );

    // Step 4: Grounded Synthesis
    const p4Start = Date.now();
    await emitStep(
      'synth',
      'in_progress',
      'Synthèse & contrôle des montants',
      'Vérification des estimations TTC, cautions et échéances...'
    );

    let replyText = '';
    let modelUsed = 'Analyse SQL';

    // Compute deterministic priority score + financial aggregates first so both LLM and fallback use exact numbers
    const enrichedTenders: Array<Record<string, unknown> & { priority_score: number; days_left: number | null }> =
      matchedTenders.map((t, index) => {
      const dl = t.deadline_at ? new Date(String(t.deadline_at)) : null;
      const daysLeft = dl && !Number.isNaN(dl.getTime()) ? Math.max(0, Math.ceil((dl.getTime() - Date.now()) / 86_400_000)) : null;
      let score = 74 - index * 5;
      if (daysLeft !== null && daysLeft <= 7) score += 14;
      else if (daysLeft !== null && daysLeft <= 15 && daysLeft > 7) score += 8;
      if (t.estimation_mad) score += 6;
      if (t.caution_mad) score += 4;
      if (t.overlap_mode === 'exclusive') score += 5;
      const priority_score = Math.max(40, Math.min(98, score));
      return { ...t, priority_score, days_left: daysLeft };
    });

    const totalCautions = enrichedTenders.reduce((acc, t) => acc + (t.caution_mad ? Number(t.caution_mad) : 0), 0);
    const totalEstTop = enrichedTenders.reduce((acc, t) => acc + (t.estimation_mad ? Number(t.estimation_mad) : 0), 0);
    const itemsWithBothFinancials = enrichedTenders.filter(
      (t) => t.estimation_mad && Number(t.estimation_mad) > 0 && t.caution_mad && Number(t.caution_mad) > 0
    );
    const itemsWithFinancials = enrichedTenders.filter(
      (t) => (t.estimation_mad && Number(t.estimation_mad) > 0) || (t.caution_mad && Number(t.caution_mad) > 0)
    );
    const highlightFinancials = (itemsWithBothFinancials.length ? itemsWithBothFinancials : itemsWithFinancials).slice(0, 3);
    const urgent7 = enrichedTenders.filter((t) => t.days_left !== null && t.days_left <= 7);
    const multiLots = enrichedTenders.filter((t) => Number(t.lots_count || 1) > 1);

    if (c.env.GEMINI_API_KEY || c.env.AI) {
      try {
        const groundingPayload = {
          now_iso: new Date().toISOString(),
          profile_applied: applyProfile && !broadenedFromProfile,
          broadened_to_global_catalog: broadenedFromProfile,
          stats: statsSummary,
          financials_overview: {
            selection_total_estimation: totalEstTop > 0 ? formatMadSimple(totalEstTop) : 'Non publiée',
            selection_total_caution: totalCautions > 0 ? formatMadSimple(totalCautions) : 'Non publiée',
            with_financials_count: itemsWithFinancials.length,
          },
          tenders: enrichedTenders.map((t) => ({
            ref: t.reference,
            kind: t.tender_kind,
            source: t.primary_source_name,
            buyer: t.buyer_name,
            region: t.region_name_fr,
            title: t.title,
            excerpt: (t.extra_json as Record<string, unknown> | undefined)?.raw_card_excerpt ?? null,
            qualification: (t.extra_json as Record<string, unknown> | undefined)?.qualification ?? null,
            visite_lieux: (t.extra_json as Record<string, unknown> | undefined)?.visite_lieux ?? null,
            delai_execution: (t.extra_json as Record<string, unknown> | undefined)?.delai_execution ?? null,
            dce_summary: (t.extra_json as Record<string, unknown> | undefined)?.dce_summary ?? null,
            deadline_at: t.deadline_at,
            estimation: t.estimation_mad ? formatMadSimple(t.estimation_mad) : 'Non publiée par le portail',
            caution: t.caution_mad ? formatMadSimple(t.caution_mad) : 'Non publiée par le portail',
            lots_count: t.lots_count,
            status: t.status,
            url: t.source_url,
          })),
          documents: docsRows,
          doc_chunks: docChunksRows,
          awards: offersRows,
        };
        const synthPrompt =
          lang === 'ar'
            ? 'أنت مساعد مرشيا الخبير في الصفقات العمومية بالمغرب. اكتب ملخصاً تنفيذياً موجزاً (4 أسطر كحد أقصى بدون نجوم * : الحجم، التقديرات والضمانات المؤقتة، الاستعجال، التوصية) باللغة العربية اعتماداً فقط على JSON (بما فيها مقتطفات doc_chunks من صفحات CPS/Avis عند توفرها) دون تكرار الجدول.'
            : "Tu es l'assistant expert Marchia sur les marchés publics marocains. Rédige UNIQUEMENT un court Résumé exécutif en français (4 lignes max, chaque ligne commençant par **Volume :**, **Estimations & Cautions :**, **Urgence :**, **Recommandation :** — N'UTILISE JAMAIS de puce `* ` ou `- `) à partir des faits vérifiés du JSON ci-dessous (exploite aussi les extraits réels `doc_chunks` issus des pages CPS/Avis quand ils sont présents, en citant le numéro de page si utile). Cite obligatoirement les montants exacts d'Estimation TTC et de Caution provisoire (ou indique explicitement s'ils ne sont pas publiés par le portail source). Tous les marchés sélectionnés ont une date limite >= now_iso. Ne génère pas de tableau markdown.";
        const llmRes = await runLLMText(
          c.env,
          synthPrompt,
          `Entreprise: ${profile?.company_name || 'Non renseignée'}\nInstructions utilisateur: ${aiPrefs.custom_instructions || 'Aucune'}\nQuestion: ${message}\nDonnées vérifiées Neon:\n${JSON.stringify(groundingPayload)}`,
          { maxTokens: 380 }
        );
        if (llmRes.text.trim()) {
          // Strip stray markdown list markers (* or -) that render awkwardly
          replyText = llmRes.text
            .trim()
            .split('\n')
            .map((line) => line.replace(/^\s*[-*•]\s+/, '').trim())
            .filter(Boolean)
            .join('\n');
          modelUsed = llmRes.model;
        }
      } catch {
        // fall through cleanly
      }
    }

    // Ensure Estimation & Caution values are explicitly present in the AI answer prose
    if (replyText && enrichedTenders.length > 0) {
      const hasEstMention = /(estimation|est\.|montant)/i.test(replyText);
      const hasCautMention = /caution/i.test(replyText);
      const hasMadValue = /\d[\d\s\u00a0]*DH/i.test(replyText);
      if (!hasEstMention || !hasCautMention || (itemsWithFinancials.length > 0 && !hasMadValue)) {
        const finLine =
          highlightFinancials.length > 0
            ? `**Estimations & Cautions :** ${highlightFinancials
                .map(
                  (x) =>
                    `\`${String(x.reference || x.primary_source_name)}\` (Est. **${
                      x.estimation_mad ? formatMadSimple(x.estimation_mad) : 'Non pub.'
                    }** · Caution **${x.caution_mad ? formatMadSimple(x.caution_mad) : 'Non pub.'}**)`
                )
                .join(' · ')}.`
            : `**Estimations & Cautions :** non publiées sur les avis sources de cette sélection (consultez les pièces DCE officielles ou filtrez les AO PMMP/ADM pour obtenir les montants chiffrés).`;
        replyText = `${replyText}\n${finLine}`;
      }
    }

    if (!replyText) {
      if (enrichedTenders.length > 0) {
        const lines: string[] = [];
        if (broadenedFromProfile) {
          lines.push(
            lang === 'ar'
              ? 'تم توسيع البحث إلى كل البوابات لعدم وجود نتائج مطابقة تماماً في قطاعات ملفك:'
              : '*Recherche élargie au catalogue global (aucune correspondance stricte dans vos secteurs enregistrés).*'
          );
        }
        const totalMatch = statsSummary?.matching_total ?? enrichedTenders.length;
        const estSum = statsSummary?.total_estimation_mad ? formatMadSimple(statsSummary.total_estimation_mad) : formatMadSimple(totalEstTop);
        const topPick = enrichedTenders[0];
        lines.push(`**Volume :** **${totalMatch} marchés actifs** (échéance >= aujourd'hui · top ${enrichedTenders.length} ci-dessous · estimation cumulée catalogue : **${estSum}**).`);
        lines.push(
          highlightFinancials.length > 0
            ? `**Estimations & Cautions :** ${highlightFinancials
                .map(
                  (x) =>
                    `\`${String(x.reference || x.primary_source_name)}\` (Est. **${
                      x.estimation_mad ? formatMadSimple(x.estimation_mad) : 'Non pub.'
                    }** · Caution **${x.caution_mad ? formatMadSimple(x.caution_mad) : 'Non pub.'}**)`
                )
                .join(' · ')}.`
            : `**Estimations & Cautions :** non publiées sur les avis sources pour cette sélection (consultez le DCE officiel).`
        );
        lines.push(
          urgent7.length > 0
            ? `**Urgence :** **${urgent7.length} dossier(s)** clôturent sous 7 jours (dont \`${topPick.reference || topPick.primary_source_name}\` à J-${urgent7[0].days_left}).`
            : `**Échéances :** **${statsSummary?.closing_30d ?? enrichedTenders.length} marché(s)** clôturent dans les 30 prochains jours.`
        );
        lines.push(
          `**Recommandation :** priorisez **${String(topPick.reference || String(topPick.title || '').slice(0, 42))}** (${String(topPick.primary_source_name || '')}) — Est. **${topPick.estimation_mad ? formatMadSimple(topPick.estimation_mad) : 'Non pub.'}** · Caution **${topPick.caution_mad ? formatMadSimple(topPick.caution_mad) : 'Non pub.'}**.`
        );
        replyText = lines.join('\n');
      } else {
        replyText =
          lang === 'ar'
            ? 'لم يتم العثور على نتائج مفتوحة حالياً بهذه المعايير. جرب توسيع القطاع أو استخدام مسح Normal.'
            : "Aucun marché actif (échéance à venir) ne correspond à ces critères. Essayez d'élargir le secteur, la région, ou lancez un scan **Normal** sur votre profil.";
      }
    }

    const vigilance: Array<{ label: string; detail: string }> = [];
    if (enrichedTenders.length > 0) {
      if (urgent7.length > 0) {
        vigilance.push({
          label: 'Délais critiques',
          detail: `${urgent7.length} dossier(s) à échéance ≤ 7 jours — préparez les pièces administratives et la caution électronique en priorité.`,
        });
      }
      if (totalCautions > 0) {
        vigilance.push({
          label: 'Trésorerie cautions',
          detail: `Les cautions provisoires cumulées sur cette sélection atteignent ${formatMadSimple(totalCautions)}.`,
        });
      }
      if (multiLots.length > 0) {
        vigilance.push({
          label: 'Marchés allotis',
          detail: `${multiLots.length} consultation(s) comportent plusieurs lots — vérifiez le détail par lot sur la fiche officielle.`,
        });
      }
      if ((docsRows as unknown[]).length > 0) {
        vigilance.push({
          label: 'Dossiers & DCE',
          detail: `${(docsRows as unknown[]).length} pièce(s) indexée(s) prêtes à consulter sur le portail source.`,
        });
      }
      if ((offersRows as unknown[]).length > 0) {
        vigilance.push({
          label: 'Références & PV',
          detail: `${(offersRows as unknown[]).length} attribution(s) trouvée(s) pour calibrer votre offre de prix (repère P25–P75).`,
        });
      }
    }

    const topRef = enrichedTenders[0]?.reference ? String(enrichedTenders[0].reference) : null;
    const followups: string[] = enrichedTenders.length
      ? [
          topRef
            ? `Analyser en détail le dossier ${topRef} (caution, estimation et pièces)`
            : 'Comparer les cautions provisoires et estimations de ces marchés',
          'Quels sont les derniers résultats et PV attribués sur ce secteur ?',
          'Lancer mon classement Normal du mois selon mes paramètres IA',
        ]
      : [
          'Quels marchés ouverts ce mois-ci sur PMMP ou ADM ?',
          'Lancer mon classement Normal du mois selon mes paramètres IA',
        ];

    await ensurePhaseMin(p4Start, 650);
    await emitStep('synth', 'done', 'Synthèse & contrôle des montants', 'Données vérifiées et prêtes');

    await sql`
      INSERT INTO ai_messages (conversation_id, role, content, cited_tender_ids)
      VALUES (${convId}::uuid, 'assistant', ${replyText}, ${citedIds}::uuid[])
    `;
    await sql`UPDATE ai_conversations SET updated_at = NOW() WHERE id = ${convId}::uuid`;

    // Stream answer progressively in smooth chunks like Claude/ChatGPT
    const words = replyText.split(/(\s+)/);
    for (let i = 0; i < words.length; i += 6) {
      await stream.writeSSE({
        data: JSON.stringify({ type: 'token', text: words.slice(i, i + 6).join('') }),
      });
    }
    await stream.writeSSE({
      data: JSON.stringify({
        type: 'structured',
        vigilance,
        followups,
        tenders: enrichedTenders,
      }),
    });
    await stream.writeSSE({ data: JSON.stringify({ type: 'tenders', items: enrichedTenders }) });
    await stream.writeSSE({ data: JSON.stringify({ type: 'done', model: modelUsed }) });
  });
});
