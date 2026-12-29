import { Hono } from 'hono';
import { streamSSE } from 'hono/streaming';
import { z } from 'zod';
import { getSql } from '../db';
import type { AppBindings, AppVariables } from '../env';
import { requireAuth } from '../security';

export const chatRouter = new Hono<{ Bindings: AppBindings; Variables: AppVariables }>();

chatRouter.use('*', requireAuth);

const chatRequestSchema = z.object({
  conversation_id: z.string().uuid().optional(),
  message: z.string().trim().min(1).max(1500),
  source_codes: z.array(z.string().trim()).max(20).optional(),
  lang: z.enum(['fr', 'ar']).default('fr'),
});

interface ExtractedIntent {
  keywords: string[];
  sector_codes: string[];
  region_codes: string[];
  source_codes: string[];
  min_budget?: number;
  max_budget?: number;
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

function fallbackExtractIntent(message: string, sourceOverride?: string[]): ExtractedIntent {
  const norm = message
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const source_codes = sourceOverride?.length ? [...sourceOverride] : [];
  if (!source_codes.length) {
    for (const [code, hints] of Object.entries(SOURCE_HINTS)) {
      if (hints.some((h) => new RegExp(`(^|[^a-z0-9])${h.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}([^a-z0-9]|$)`, 'i').test(norm))) {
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

  const sourceTokens = new Set(Object.values(SOURCE_HINTS).flatMap((arr) => arr.flatMap((x) => x.split(/\s+/))));
  const stop = new Set([
    'trouve', 'moi', 'les', 'des', 'pour', 'dans', 'avec', 'sans', 'maroc', 'appel', 'appels', 'offre', 'offres',
    'marche', 'marches', 'public', 'publics', 'cette', 'semaine', 'ouvert', 'ouverts', 'hors', 'pmmp', 'entre',
    'plus', 'chercher', 'quels', 'quelles', 'sont', 'donne', 'liste', 'disponible', 'disponibles', 'voir', 'est',
  ]);
  const keywords = norm
    .replace(/[^\w\u0600-\u06FF]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stop.has(w) && !sourceTokens.has(w))
    .slice(0, 5);

  return {
    keywords,
    sector_codes,
    region_codes,
    source_codes,
  };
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
    'Extract Moroccan public procurement filters from the user message as compact JSON with keys: ' +
    'keywords (string[]), sector_codes (subset of btp,it,energie_eau,etudes,fournitures,transport,sante,services), ' +
    'region_codes (subset of TTA,ORI,FMK,RSK,BMK,CSK,MSF,DTF,SMA,GON,LSH,DOD), ' +
    'source_codes (subset of pmmp_ao,pmmp_bdc,marsa_maroc,bkam,iam,ram,tangermed,onee,adm,redal,srm_sm,worldbank,ungm,afdb,ebrd). ' +
    'Return valid JSON only.';

  try {
    let rawJson = '';
    if (env.GEMINI_API_KEY) {
      const endpoint =
        env.CF_AI_GATEWAY_URL ||
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent';
      const resp = await fetch(`${endpoint}?key=${encodeURIComponent(env.GEMINI_API_KEY)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\nUser: ${message}` }] }],
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 200, temperature: 0 },
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      }
    } else if (env.AI) {
      const res = (await env.AI.run('@cf/meta/llama-3.1-8b-instruct-fast' as never, {
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
        max_tokens: 200,
      } as never)) as { response?: string };
      rawJson = res.response ?? '';
    }

    const match = rawJson.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]) as Partial<ExtractedIntent>;
      return {
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords.slice(0, 5) : fallback.keywords,
        sector_codes: Array.isArray(parsed.sector_codes) && parsed.sector_codes.length ? parsed.sector_codes : fallback.sector_codes,
        region_codes: Array.isArray(parsed.region_codes) && parsed.region_codes.length ? parsed.region_codes : fallback.region_codes,
        source_codes: sourceOverride?.length
          ? sourceOverride
          : Array.isArray(parsed.source_codes) && parsed.source_codes.length
          ? parsed.source_codes
          : fallback.source_codes,
      };
    }
  } catch {
    // Fall back silently to deterministic extractor
  }
  return fallback;
}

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
  const messages = await sql`
    SELECT id, role, content, cited_tender_ids, created_at
    FROM ai_messages
    WHERE conversation_id = ${convId}::uuid
    ORDER BY id ASC
  `;
  return c.json({ conversation: conv[0], messages });
});

chatRouter.post('/', async (c) => {
  const userId = c.get('userId')!;
  const parsed = chatRequestSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid chat payload' }, 400);
  }

  const { conversation_id, message, source_codes, lang } = parsed.data;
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
    return c.json({ error: 'Daily AI assistant quota reached (20/24h)' }, 429);
  }

  let convId = conversation_id;
  if (!convId) {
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

  // 1. Extract grounded SQL intent (uses LLM if configured, else deterministic)
  const intent = await extractIntentWithLLM(c.env, message, source_codes);

  // 2. Run grounded Neon SQL query (never hallucinate tenders)
  const params: unknown[] = [];
  const conds: string[] = [`t.status != 'cancelled'`];

  if (intent.source_codes.length) {
    params.push(intent.source_codes);
    conds.push(`src.code = ANY($${params.length}::text[])`);
  }
  if (intent.region_codes.length) {
    params.push(intent.region_codes);
    conds.push(`r.code = ANY($${params.length}::text[])`);
  }
  if (intent.sector_codes.length) {
    params.push(intent.sector_codes);
    conds.push(`EXISTS (
      SELECT 1 FROM tender_sectors ts
      JOIN sectors sec ON sec.id = ts.sector_id
      LEFT JOIN sectors psec ON psec.id = sec.parent_id
      WHERE ts.tender_id = t.id AND (sec.code = ANY($${params.length}::text[]) OR psec.code = ANY($${params.length}::text[]))
    )`);
  }
  if (intent.keywords.length && !intent.sector_codes.length) {
    const kwConds = intent.keywords.map((kw) => {
      params.push(`%${kw}%`);
      return `t.title_norm ILIKE $${params.length}`;
    });
    conds.push(`(${kwConds.join(' OR ')})`);
  }

  const sqlText = `
    SELECT t.id, t.reference, t.title, t.buyer_name, t.deadline_at, t.estimation_mad, t.caution_mad,
           t.currency, t.status, t.source_url, src.code AS primary_source_code, src.name AS primary_source_name,
           src.overlap_mode, r.name_fr AS region_name_fr
    FROM tenders t
    JOIN sources src ON src.id = t.source_id
    LEFT JOIN regions r ON r.id = t.region_id
    WHERE ${conds.join(' AND ')}
    ORDER BY (t.deadline_at IS NULL) ASC, t.deadline_at ASC NULLS LAST, t.updated_at DESC
    LIMIT 5
  `;
  const matchedTenders = await sql.query(sqlText, params) as Array<Record<string, unknown>>;
  const citedIds = matchedTenders.map((t) => String(t.id));

  const replyText =
    matchedTenders.length > 0
      ? lang === 'ar'
        ? `تم العثور على ${matchedTenders.length} طلبات عروض مطابقة في قاعدة بيانات مرشيا الموحدة:`
        : `Voici ${matchedTenders.length} marchés correspondants extraits directement du catalogue unifié Marchia :`
      : lang === 'ar'
      ? 'لم يتم العثور على نتائج مطابقة حالياً بهذه المعايير. جرب توسيع القطاع أو الجهة.'
      : "Aucun marché actif ne correspond exactement à ces critères. Essayez d'élargir le secteur ou la région.";

  await sql`
    INSERT INTO ai_messages (conversation_id, role, content, cited_tender_ids)
    VALUES (${convId}::uuid, 'assistant', ${replyText}, ${citedIds}::uuid[])
  `;
  await sql`UPDATE ai_conversations SET updated_at = NOW() WHERE id = ${convId}::uuid`;

  return streamSSE(c, async (stream) => {
    await stream.writeSSE({ data: JSON.stringify({ type: 'meta', conversation_id: convId, intent }) });
    await stream.writeSSE({ data: JSON.stringify({ type: 'token', text: replyText }) });
    await stream.writeSSE({ data: JSON.stringify({ type: 'tenders', items: matchedTenders }) });
    await stream.writeSSE({ data: JSON.stringify({ type: 'done' }) });
  });
});
