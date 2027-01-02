import { Hono } from 'hono';
import { getSql } from '../db';
import type { AppBindings, AppVariables } from '../env';
import { requireAuth, timingSafeEqualStr } from '../security';

export const telegramRouter = new Hono<{ Bindings: AppBindings; Variables: AppVariables }>();

let cachedBotUsername: string | null = null;

const TG_SEP = '━━━━━━━━━━━━━━━━━━';

const SEARCH_STOP_WORDS = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'de', 'du', 'au', 'aux', 'en', 'et', 'ou', 'a', 'à',
  'pour', 'par', 'sur', 'dans', 'avec', 'sans', 'sous', 'vers', 'chez', 'donne', 'donner',
  'trouve', 'trouver', 'cherche', 'chercher', 'quels', 'quelles', 'quel', 'quelle', 'sont',
  'est', 'marche', 'marches', 'marcher', 'marchés', 'public', 'publics', 'offre', 'offres',
  'appel', 'appels', 'bon', 'bons', 'commande', 'commandes', 'ao', 'bdc', 'voir', 'liste',
  'lister', 'moi', 'nous', 'cette', 'semaine', 'mois', 'ce', 'ces', 'tout', 'tous', 'toutes',
]);

function escHtml(s: string | null | undefined): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fmtMad(val: unknown): string {
  if (val === null || val === undefined || val === '') return 'Non publiée';
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return 'Non publiée';
  return `${Math.round(n).toLocaleString('fr-FR')} DH`;
}

function fmtDeadlineFr(iso: unknown): string {
  if (!iso) return 'Non précisée';
  const d = new Date(String(iso));
  if (Number.isNaN(d.getTime())) return String(iso);
  const datePart = d.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Casablanca',
  });
  const timePart = d.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Africa/Casablanca',
  });
  const diffDays = Math.ceil((d.getTime() - Date.now()) / 86_400_000);
  const countdown = diffDays >= 0 ? ` <i>(J-${diffDays})</i>` : '';
  return `<b>${datePart} · ${timePart}</b>${countdown}`;
}

function generateLinkToken(): string {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(36).padStart(2, '0'))
    .join('')
    .slice(0, 24);
}

async function callTelegramApi(
  botToken: string,
  method: string,
  payload?: Record<string, unknown>
): Promise<{ ok: boolean; result?: unknown; description?: string }> {
  const resp = await fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: payload ? 'POST' : 'GET',
    headers: payload ? { 'Content-Type': 'application/json' } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
  });
  return resp.json().catch(() => ({ ok: false, description: `HTTP ${resp.status}` })) as Promise<{
    ok: boolean;
    result?: unknown;
    description?: string;
  }>;
}

async function resolveBotUsername(env: AppBindings): Promise<string | null> {
  if (env.TELEGRAM_BOT_USERNAME) {
    return env.TELEGRAM_BOT_USERNAME.replace(/^@/, '').trim();
  }
  if (cachedBotUsername) return cachedBotUsername;
  if (!env.TELEGRAM_BOT_TOKEN) return null;
  try {
    const me = await callTelegramApi(env.TELEGRAM_BOT_TOKEN, 'getMe');
    const uname = (me.result as { username?: string } | undefined)?.username;
    if (me.ok && uname) {
      cachedBotUsername = uname;
      return uname;
    }
  } catch {
    // ignore network failure
  }
  return null;
}

function getWebUrl(env: AppBindings): string {
  return (env.WEB_APP_URL || 'https://marchia-web.aiberg-startup.workers.dev').replace(/\/+$/, '');
}

function extractSearchTerms(rawQuery: string): string[] {
  const normalized = rawQuery
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ');
  const rawTokens = normalized.split(/\s+/).filter(Boolean);
  const meaningful = rawTokens.filter((tok) => tok.length >= 3 && !SEARCH_STOP_WORDS.has(tok));
  return Array.from(new Set(meaningful)).slice(0, 6);
}

function formatTenderCard(row: Record<string, unknown>, webUrl: string): {
  text: string;
  reply_markup: Record<string, unknown>;
} {
  const kind = String(row.tender_kind || 'ao');
  const kindBadge =
    kind === 'bdc'
      ? '🛒 <b>BON DE COMMANDE</b>'
      : kind === 'donor'
      ? '🌍 <b>BAILLEUR INTERNATIONAL</b>'
      : "🏛 <b>APPEL D'OFFRES</b>";

  const sourceLabel = escHtml(String(row.source_name || row.source_code || 'PMMP'));
  const refBadge = row.reference ? ` · Réf. <code>${escHtml(String(row.reference))}</code>` : '';

  const titleRaw = String(row.title || 'Avis sans titre')
    .trim()
    .replace(/\s*D[ée]tail\s*(?:\.\.\.|…)?$/i, '')
    .trim();
  const titleTrimmed = titleRaw.length > 200 ? `${titleRaw.slice(0, 197).trimEnd()}...` : titleRaw;

  const zoneParts = [row.region_name_fr, row.location_raw]
    .map((v) => String(v ?? '').trim())
    .filter(Boolean);
  const zone = zoneParts.length > 0 ? Array.from(new Set(zoneParts)).join(' · ') : 'Maroc';

  const hasEst = row.estimation_mad !== null && row.estimation_mad !== undefined && Number(row.estimation_mad) > 0;
  const hasCaution = row.caution_mad !== null && row.caution_mad !== undefined && Number(row.caution_mad) > 0;

  const financeLine =
    hasEst || hasCaution
      ? `• <b>Estimation :</b> <b>${fmtMad(row.estimation_mad)}</b>` +
        (hasCaution ? ` · Caution : <b>${fmtMad(row.caution_mad)}</b>` : '')
      : kind === 'bdc'
      ? '• <b>Budget :</b> Sur devis (BDC)'
      : '• <b>Estimation :</b> Non publiée';

  const lines: string[] = [
    `${kindBadge} · <code>${sourceLabel}</code>${refBadge}`,
    `<b>${escHtml(titleTrimmed)}</b>`,
    TG_SEP,
    `• <b>Acheteur :</b> ${escHtml(String(row.buyer_name || 'Organisme public'))}`,
    `• <b>Zone :</b> ${escHtml(zone)}`,
    financeLine,
    `• <b>Clôture :</b> ${fmtDeadlineFr(row.deadline_at)}`,
  ];

  const nature = row.nature_prestation ? String(row.nature_prestation).trim() : '';
  if (nature) {
    lines.push(`• <b>Nature :</b> ${escHtml(nature.slice(0, 110))}`);
  }

  const qualification = row.qualification ? String(row.qualification).trim() : '';
  if (qualification) {
    lines.push(`🏷 <b>Qualification :</b> ${escHtml(qualification.slice(0, 100))}`);
  }
  const visiteLieux = row.visite_lieux ? String(row.visite_lieux).trim() : '';
  if (visiteLieux) {
    lines.push(`📍 <b>Visite :</b> ${escHtml(visiteLieux.slice(0, 100))}`);
  }
  const delaiExecution = row.delai_execution ? String(row.delai_execution).trim() : '';
  if (delaiExecution) {
    lines.push(`⏱ <b>Délai :</b> ${escHtml(delaiExecution.slice(0, 80))}`);
  }

  const articles = Array.isArray(row.articles) ? (row.articles as string[]).filter(Boolean) : [];
  if (articles.length > 0) {
    const preview = articles.slice(0, 3).map((a) => escHtml(a.replace(/^#\d+\s*/, '').slice(0, 48))).join(' · ');
    lines.push(`• <b>Articles (${articles.length}) :</b> ${preview}${articles.length > 3 ? '...' : ''}`);
  }

  const tid = String(row.id);
  const rawSourceUrl = String(row.source_url || '').trim();
  const officialUrl = /^https?:\/\//i.test(rawSourceUrl) ? rawSourceUrl : `${webUrl}/ao`;

  return {
    text: lines.join('\n'),
    reply_markup: {
      inline_keyboard: [
        [
          { text: '🔖 Suivre ce marché', callback_data: `save:${tid}` },
          { text: '📊 Fiche Marchia', url: `${webUrl}/app?tender=${tid}` },
        ],
        [{ text: '🌐 Portail officiel ↗', url: officialUrl }],
      ],
    },
  };
}

async function sendMainMenu(
  botToken: string,
  chatId: string,
  text: string,
  webUrl: string
) {
  return callTelegramApi(botToken, 'sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    reply_markup: {
      inline_keyboard: [
        [
          { text: '⚡ Scan du mois (Top 5)', callback_data: 'normal' },
          { text: '📊 Mon profil', callback_data: 'profil' },
        ],
        [
          { text: '⏸️ Pause alertes', callback_data: 'pause' },
          { text: '▶️ Reprendre', callback_data: 'resume' },
        ],
        [{ text: '⚙️ Régler mes alertes sur MARCH|IA', url: `${webUrl}/alerts` }],
      ],
    },
  });
}

async function sendTenderCards(
  botToken: string,
  chatId: string,
  headerHtml: string,
  rows: Array<Record<string, unknown>>,
  webUrl: string
) {
  await callTelegramApi(botToken, 'sendMessage', {
    chat_id: chatId,
    text: headerHtml,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  });

  for (const row of rows) {
    const card = formatTenderCard(row, webUrl);
    await callTelegramApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: card.text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      reply_markup: card.reply_markup,
    });
  }
}

async function sendMatchingDigest(
  env: AppBindings,
  chatId: string,
  userProfile: Record<string, unknown>
) {
  const botToken = env.TELEGRAM_BOT_TOKEN!;
  const webUrl = getWebUrl(env);
  const sql = getSql(env);

  const sectorIds = Array.isArray(userProfile.sector_ids) ? (userProfile.sector_ids as number[]) : [];
  const regionIds = Array.isArray(userProfile.region_ids) ? (userProfile.region_ids as number[]) : [];
  const aiPrefs =
    userProfile.ai_preferences && typeof userProfile.ai_preferences === 'object'
      ? (userProfile.ai_preferences as Record<string, unknown>)
      : {};
  const sourceCodes =
    Array.isArray(aiPrefs.preferred_source_codes) && aiPrefs.preferred_source_codes.length > 0
      ? (aiPrefs.preferred_source_codes as string[])
      : Array.isArray(userProfile.source_codes)
      ? (userProfile.source_codes as string[])
      : [];
  const excludeKeywords = Array.isArray(aiPrefs.exclude_keywords)
    ? (aiPrefs.exclude_keywords as string[]).map((k) => String(k).trim().toLowerCase()).filter(Boolean)
    : [];

  const minDaysLeft = Math.max(1, Number(aiPrefs.min_days_left ?? 1) || 1);
  const includeKinds = Array.isArray(aiPrefs.include_kinds) && aiPrefs.include_kinds.length > 0
    ? (aiPrefs.include_kinds as string[])
    : Array.isArray(userProfile.tender_kinds) && userProfile.tender_kinds.length > 0
    ? (userProfile.tender_kinds as string[])
    : ['ao', 'bdc'];

  const minBudget = aiPrefs.min_budget_mad
    ? Number(aiPrefs.min_budget_mad)
    : userProfile.min_budget_mad
    ? Number(userProfile.min_budget_mad)
    : null;
  const maxBudget = aiPrefs.max_budget_mad
    ? Number(aiPrefs.max_budget_mad)
    : userProfile.max_budget_mad
    ? Number(userProfile.max_budget_mad)
    : null;

  const baseParams: unknown[] = [minDaysLeft];
  const baseConds: string[] = [
    `t.status IN ('open', 'modified')`,
    `(t.deadline_at IS NULL OR t.deadline_at >= NOW() + make_interval(days => $1))`,
  ];

  if (sectorIds.length > 0) {
    baseParams.push(sectorIds);
    baseConds.push(`EXISTS (
      SELECT 1 FROM tender_sectors ts
      JOIN sectors sec ON sec.id = ts.sector_id
      WHERE ts.tender_id = t.id
        AND (sec.id = ANY($${baseParams.length}::int[]) OR sec.parent_id = ANY($${baseParams.length}::int[]))
    )`);
  }
  if (regionIds.length > 0) {
    baseParams.push(regionIds);
    baseConds.push(`t.region_id = ANY($${baseParams.length}::int[])`);
  }
  if (sourceCodes.length > 0) {
    baseParams.push(sourceCodes);
    baseConds.push(`src.code = ANY($${baseParams.length}::text[])`);
  }
  if (minBudget !== null && minBudget > 0) {
    baseParams.push(minBudget);
    baseConds.push(`t.estimation_mad IS NOT NULL AND t.estimation_mad >= $${baseParams.length}`);
  }
  if (maxBudget !== null && maxBudget > 0) {
    baseParams.push(maxBudget);
    baseConds.push(`(t.estimation_mad IS NULL OR t.estimation_mad <= $${baseParams.length})`);
  }
  for (const kw of excludeKeywords) {
    const normKw = kw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    if (normKw) {
      baseParams.push(`%${normKw}%`);
      baseConds.push(`t.title_norm NOT ILIKE $${baseParams.length}`);
    }
  }

  const selectCols = `
    SELECT t.id, t.reference, t.title, t.tender_kind, t.buyer_name, t.deadline_at,
           t.estimation_mad, t.caution_mad, t.source_url, t.location_raw,
           t.extra_json->>'nature_prestation' AS nature_prestation,
           t.extra_json->>'qualification' AS qualification,
           t.extra_json->>'visite_lieux' AS visite_lieux,
           t.extra_json->>'delai_execution' AS delai_execution,
           t.extra_json->'articles' AS articles,
           src.code AS source_code, src.name AS source_name, r.name_fr AS region_name_fr
    FROM tenders t
    JOIN sources src ON src.id = t.source_id
    LEFT JOIN regions r ON r.id = t.region_id
  `;

  const wantsAo = includeKinds.includes('ao') || includeKinds.includes('donor');
  const wantsBdc = includeKinds.includes('bdc');

  let combined: Array<Record<string, unknown>> = [];

  if (wantsAo && wantsBdc) {
    const aoRows = (await sql.query(
      `${selectCols} WHERE ${baseConds.join(' AND ')} AND t.tender_kind IN ('ao', 'donor') ORDER BY (t.estimation_mad IS NULL) ASC, t.deadline_at ASC, t.updated_at DESC LIMIT 3`,
      baseParams
    )) as Array<Record<string, unknown>>;

    const bdcLimit = Math.max(2, 5 - aoRows.length);
    const bdcRows = (await sql.query(
      `${selectCols} WHERE ${baseConds.join(' AND ')} AND t.tender_kind = 'bdc' ORDER BY t.deadline_at ASC, t.updated_at DESC LIMIT ${bdcLimit}`,
      baseParams
    )) as Array<Record<string, unknown>>;

    combined = [...aoRows, ...bdcRows].slice(0, 5);
  } else {
    baseParams.push(includeKinds);
    const rows = (await sql.query(
      `${selectCols} WHERE ${baseConds.join(' AND ')} AND t.tender_kind = ANY($${baseParams.length}::text[]) ORDER BY (t.estimation_mad IS NULL) ASC, t.deadline_at ASC, t.updated_at DESC LIMIT 5`,
      baseParams
    )) as Array<Record<string, unknown>>;
    combined = rows;
  }

  if (!combined.length) {
    await sendMainMenu(
      botToken,
      chatId,
      `<b>Aucun marché actif à J+${minDaysLeft} minimum</b> pour vos secteurs actuels.\n` +
        `<i>Astuce : envoyez directement des mots-clés (ex : « espaces verts Rabat ») ou ajustez vos paramètres sur le web.</i>`,
      webUrl
    );
    return;
  }

  const aoCount = combined.filter((r) => r.tender_kind !== 'bdc').length;
  const bdcCount = combined.filter((r) => r.tender_kind === 'bdc').length;
  await sendTenderCards(
    botToken,
    chatId,
    `<b>⚡ Scan Normal · Top ${combined.length} opportunités (J+${minDaysLeft} min)</b>\n` +
      `📊 Répartition : <b>${aoCount} AO</b> · <b>${bdcCount} BDC</b>\n` +
      `<i>Tapez un mot-clé à tout moment pour lancer une recherche ciblée.</i>`,
    combined,
    webUrl
  );
}

async function sendTextSearchResults(
  env: AppBindings,
  chatId: string,
  queryRaw: string
) {
  const botToken = env.TELEGRAM_BOT_TOKEN!;
  const webUrl = getWebUrl(env);
  const sql = getSql(env);

  const compactRef = queryRaw.replace(/\s+/g, '').toUpperCase();
  const looksLikeRef = /^(?=[A-Z0-9/-]*\d)[A-Z0-9-]{1,12}(?:\/[A-Z0-9-]{1,12}){1,4}$/.test(compactRef);

  const terms = extractSearchTerms(queryRaw);
  if (!terms.length && !looksLikeRef) {
    await sendMainMenu(
      botToken,
      chatId,
      `<b>🔎 Recherche trop courte</b>\nEnvoyez un mot-clé concret, par exemple :\n• <code>espaces verts</code>\n• <code>matériel informatique</code>\n• <code>voirie Tanger</code>`,
      webUrl
    );
    return;
  }

  const runSearch = async (useAnd: boolean) => {
    if (looksLikeRef) {
      return (await sql.query(
        `
        SELECT t.id, t.reference, t.title, t.tender_kind, t.buyer_name, t.deadline_at,
               t.estimation_mad, t.caution_mad, t.source_url, t.location_raw,
               t.extra_json->>'nature_prestation' AS nature_prestation,
               t.extra_json->>'qualification' AS qualification,
               t.extra_json->>'visite_lieux' AS visite_lieux,
               t.extra_json->>'delai_execution' AS delai_execution,
               t.extra_json->'articles' AS articles,
               src.code AS source_code, src.name AS source_name, r.name_fr AS region_name_fr
        FROM tenders t
        JOIN sources src ON src.id = t.source_id
        LEFT JOIN regions r ON r.id = t.region_id
        WHERE t.status != 'cancelled'
          AND REPLACE(UPPER(COALESCE(t.reference, '')), ' ', '') = $1
        ORDER BY t.updated_at DESC
        LIMIT 5
        `,
        [compactRef]
      )) as Array<Record<string, unknown>>;
    }
    const params: unknown[] = terms.map((t) => `%${t}%`);
    const clauses = terms.map(
      (_, idx) =>
        `(t.title_norm ILIKE $${idx + 1} OR COALESCE(t.buyer_norm, '') ILIKE $${idx + 1} OR COALESCE(t.reference, '') ILIKE $${idx + 1} OR COALESCE(t.extra_json->>'nature_prestation', '') ILIKE $${idx + 1})`
    );
    const condExpr = clauses.join(useAnd ? ' AND ' : ' OR ');
    return (await sql.query(
      `
      SELECT t.id, t.reference, t.title, t.tender_kind, t.buyer_name, t.deadline_at,
             t.estimation_mad, t.caution_mad, t.source_url, t.location_raw,
             t.extra_json->>'nature_prestation' AS nature_prestation,
             t.extra_json->>'qualification' AS qualification,
             t.extra_json->>'visite_lieux' AS visite_lieux,
             t.extra_json->>'delai_execution' AS delai_execution,
             t.extra_json->'articles' AS articles,
             src.code AS source_code, src.name AS source_name, r.name_fr AS region_name_fr
      FROM tenders t
      JOIN sources src ON src.id = t.source_id
      LEFT JOIN regions r ON r.id = t.region_id
      WHERE t.status IN ('open', 'modified')
        AND (t.deadline_at IS NULL OR t.deadline_at >= NOW() + INTERVAL '1 day')
        AND (${condExpr})
      ORDER BY (t.estimation_mad IS NULL) ASC, t.deadline_at ASC
      LIMIT 5
      `,
      params
    )) as Array<Record<string, unknown>>;
  };

  let rows = await runSearch(true);
  if (!rows.length && terms.length > 1) {
    rows = await runSearch(false);
  }

  if (!rows.length) {
    await sendMainMenu(
      botToken,
      chatId,
      `<b>🔎 Aucun marché ouvert trouvé pour « ${escHtml(terms.join(' '))} »</b>\n` +
        `Essayez un terme plus court (ex : <code>jardinage</code>, <code>arrosage</code>, <code>serveur</code>) ou lancez /normal.`,
      webUrl
    );
    return;
  }

  await sendTenderCards(
    botToken,
    chatId,
    `<b>🔎 Résultats pour « ${escHtml(terms.join(' '))} »</b> · Top ${rows.length} avis ouverts (J+1 min)`,
    rows,
    webUrl
  );
}

async function sendProfileOverview(
  env: AppBindings,
  chatId: string,
  userProf: Record<string, unknown>
) {
  const botToken = env.TELEGRAM_BOT_TOKEN!;
  const webUrl = getWebUrl(env);
  const sql = getSql(env);
  const uid = String(userProf.user_id);

  const sectorIds = Array.isArray(userProf.sector_ids) ? (userProf.sector_ids as number[]) : [];
  const regionIds = Array.isArray(userProf.region_ids) ? (userProf.region_ids as number[]) : [];

  const [sectorRowsRaw, regionRowsRaw, ruleRowsRaw] = await Promise.all([
    sectorIds.length > 0
      ? sql`SELECT name_fr FROM sectors WHERE id = ANY(${sectorIds}::int[]) ORDER BY id ASC`
      : Promise.resolve([]),
    regionIds.length > 0
      ? sql`SELECT name_fr FROM regions WHERE id = ANY(${regionIds}::int[]) ORDER BY id ASC`
      : Promise.resolve([]),
    sql`
      SELECT name, is_active, tender_kinds, max_caution_mad, min_days_left, channels
      FROM alert_rules
      WHERE user_id = ${uid}
      ORDER BY created_at ASC
    `,
  ]);

  const sectorRows = sectorRowsRaw as Array<{ name_fr: string }>;
  const regionRows = regionRowsRaw as Array<{ name_fr: string }>;
  const ruleRows = ruleRowsRaw as Array<{
    name: string;
    is_active: boolean;
    tender_kinds: string[];
    max_caution_mad: number | string | null;
    min_days_left: number | null;
    channels: string[];
  }>;

  const secList = sectorRows.length
    ? sectorRows.map((s) => `  • ${escHtml(s.name_fr)}`).join('\n')
    : '  • Tous secteurs';
  const regList = regionRows.length
    ? regionRows.map((r) => escHtml(r.name_fr)).join(', ')
    : 'Tout le Maroc';

  const rulesTxt = ruleRows.length
    ? ruleRows
        .map((r) => {
          const kinds = Array.isArray(r.tender_kinds) && r.tender_kinds.length ? r.tender_kinds.map((k) => k.toUpperCase()).join('+') : 'AO+BDC';
          const caution = r.max_caution_mad ? ` · Caution ≤ ${fmtMad(r.max_caution_mad)}` : '';
          const jMin = ` · J≥${r.min_days_left ?? 1}`;
          return `  ${r.is_active ? '🟢' : '⏸️'} <b>${escHtml(r.name)}</b> <i>(${kinds}${caution}${jMin})</i>`;
        })
        .join('\n')
    : '  Aucune règle configurée.';

  await sendMainMenu(
    botToken,
    chatId,
    `<b>📊 Profil &amp; Veille MARCH|IA</b>\n` +
      TG_SEP +
      `\n• <b>Entreprise :</b> ${escHtml(String(userProf.company_name || 'Mon Entreprise'))}\n` +
      `• <b>Zones :</b> ${regList}\n\n` +
      `<b>Secteurs suivis :</b>\n${secList}\n\n` +
      `<b>Règles d’alertes :</b>\n${rulesTxt}`,
    webUrl
  );
}

// ============================================================================
// Authenticated Web Endpoints (/api/telegram/*)
// ============================================================================

telegramRouter.get('/status', requireAuth, async (c) => {
  const userId = c.get('userId')!;
  const sql = getSql(c.env);
  const [rows, botUsername] = await Promise.all([
    sql`
      SELECT telegram_chat_id, telegram_username, telegram_linked_at
      FROM user_profiles
      WHERE user_id = ${userId}
      LIMIT 1
    `,
    resolveBotUsername(c.env),
  ]);

  const prof = rows[0] as
    | { telegram_chat_id?: string | null; telegram_username?: string | null; telegram_linked_at?: string | null }
    | undefined;

  return c.json({
    linked: Boolean(prof?.telegram_chat_id),
    username: prof?.telegram_username ?? null,
    linked_at: prof?.telegram_linked_at ?? null,
    bot_configured: Boolean(c.env.TELEGRAM_BOT_TOKEN),
    bot_username: botUsername,
  });
});

telegramRouter.post('/link-token', requireAuth, async (c) => {
  const userId = c.get('userId')!;
  const token = generateLinkToken();
  const sql = getSql(c.env);

  await sql`
    INSERT INTO user_profiles (user_id, telegram_link_token, telegram_link_expires_at)
    VALUES (${userId}, ${token}, NOW() + INTERVAL '15 minutes')
    ON CONFLICT (user_id) DO UPDATE SET
      telegram_link_token = EXCLUDED.telegram_link_token,
      telegram_link_expires_at = EXCLUDED.telegram_link_expires_at,
      updated_at = NOW()
  `;

  const botUsername = await resolveBotUsername(c.env);
  return c.json({
    token,
    command: `/start ${token}`,
    deep_link: botUsername ? `https://t.me/${botUsername}?start=${token}` : null,
    bot_username: botUsername,
    bot_configured: Boolean(c.env.TELEGRAM_BOT_TOKEN),
    expires_in_seconds: 900,
  });
});

telegramRouter.post('/test', requireAuth, async (c) => {
  if (!c.env.TELEGRAM_BOT_TOKEN) {
    return c.json({ error: 'TELEGRAM_BOT_TOKEN non configuré sur le serveur' }, 503);
  }
  const userId = c.get('userId')!;
  const sql = getSql(c.env);
  const rows = await sql`
    SELECT telegram_chat_id, company_name, sector_ids
    FROM user_profiles
    WHERE user_id = ${userId}
    LIMIT 1
  `;
  const prof = rows[0] as
    | { telegram_chat_id?: string | null; company_name?: string | null; sector_ids?: number[] }
    | undefined;

  if (!prof?.telegram_chat_id) {
    return c.json({ error: 'Compte Telegram non encore lié' }, 400);
  }

  const sectorCount = Array.isArray(prof.sector_ids) ? prof.sector_ids.length : 0;
  const res = await sendMainMenu(
    c.env.TELEGRAM_BOT_TOKEN,
    prof.telegram_chat_id,
    `<b>✅ Liaison MARCH|IA active</b>\n` +
      TG_SEP +
      `\n• <b>Entreprise :</b> ${escHtml(prof.company_name || 'Mon Entreprise')}\n` +
      `• <b>Secteurs actifs :</b> ${sectorCount || 'Tous'}\n\n` +
      `Tapez <code>/normal</code> ou envoyez un mot-clé (ex : <code>espaces verts</code>) pour rechercher.`,
    getWebUrl(c.env)
  );

  if (!res.ok) {
    return c.json({ error: res.description || 'Échec envoi Telegram' }, 502);
  }
  return c.json({ sent: true });
});

telegramRouter.delete('/link', requireAuth, async (c) => {
  const userId = c.get('userId')!;
  const sql = getSql(c.env);
  await sql`
    UPDATE user_profiles
    SET telegram_chat_id = NULL,
        telegram_username = NULL,
        telegram_linked_at = NULL,
        telegram_link_token = NULL,
        telegram_link_expires_at = NULL,
        updated_at = NOW()
    WHERE user_id = ${userId}
  `;
  return c.json({ unlinked: true });
});

// ============================================================================
// Public Signed Telegram Webhook (POST /api/telegram/webhook)
// ============================================================================

telegramRouter.post('/webhook', async (c) => {
  if (!c.env.TELEGRAM_BOT_TOKEN) {
    return c.json({ ok: false, error: 'Bot token missing' }, 503);
  }
  if (c.env.TELEGRAM_WEBHOOK_SECRET) {
    const got = c.req.header('X-Telegram-Bot-Api-Secret-Token') ?? '';
    const valid = got ? await timingSafeEqualStr(got, c.env.TELEGRAM_WEBHOOK_SECRET) : false;
    if (!valid) {
      return c.json({ error: 'Invalid webhook secret' }, 403);
    }
  }

  const update = (await c.req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!update) return c.json({ ok: true });

  const sql = getSql(c.env);
  const botToken = c.env.TELEGRAM_BOT_TOKEN;
  const webUrl = getWebUrl(c.env);

  // 1. Handle Inline Button Callbacks (save, unsave, normal, profil, pause, resume)
  const cb = update.callback_query as
    | {
        id: string;
        data?: string;
        from?: { id: number; username?: string };
        message?: { chat?: { id: number }; message_id?: number; reply_markup?: { inline_keyboard?: Array<Array<Record<string, string>>> } };
      }
    | undefined;

  if (cb) {
    const chatId = cb.message?.chat?.id ? String(cb.message.chat.id) : cb.from?.id ? String(cb.from.id) : '';
    const data = cb.data ?? '';

    const userRows = chatId
      ? await sql`SELECT * FROM user_profiles WHERE telegram_chat_id = ${chatId} LIMIT 1`
      : [];
    const userProf = userRows[0] as Record<string, unknown> | undefined;

    if (!userProf) {
      await callTelegramApi(botToken, 'answerCallbackQuery', {
        callback_query_id: cb.id,
        text: 'Liez d’abord votre compte depuis MARCH|IA -> Alertes.',
        show_alert: true,
      });
      return c.json({ ok: true });
    }

    const userId = String(userProf.user_id);

    if (data.startsWith('save:') || data.startsWith('unsave:')) {
      const isSave = data.startsWith('save:');
      const tenderId = data.slice(isSave ? 5 : 7).trim();
      if (/^[0-9a-f-]{36}$/i.test(tenderId)) {
        if (isSave) {
          await sql`
            INSERT INTO saved_items (user_id, tender_id, stage)
            VALUES (${userId}, ${tenderId}::uuid, 'to_study')
            ON CONFLICT (user_id, tender_id) DO UPDATE SET updated_at = NOW()
          `;
        } else {
          await sql`
            DELETE FROM saved_items WHERE user_id = ${userId} AND tender_id = ${tenderId}::uuid
          `;
        }
        await callTelegramApi(botToken, 'answerCallbackQuery', {
          callback_query_id: cb.id,
          text: isSave ? '✅ Ajouté à Mes suivis sur MARCH|IA' : 'Retiré de Mes suivis',
        });

        if (cb.message?.message_id) {
          const oldKeyboard = cb.message.reply_markup?.inline_keyboard ?? [];
          const nextKeyboard = oldKeyboard.map((row) =>
            row.map((btn) =>
              btn.callback_data === data
                ? {
                    text: isSave ? '✅ Suivi dans MARCH|IA (Retirer)' : '🔖 Suivre ce marché',
                    callback_data: isSave ? `unsave:${tenderId}` : `save:${tenderId}`,
                  }
                : btn
            )
          );
          await callTelegramApi(botToken, 'editMessageReplyMarkup', {
            chat_id: chatId,
            message_id: cb.message.message_id,
            reply_markup: { inline_keyboard: nextKeyboard },
          });
        }
      }
      return c.json({ ok: true });
    }

    if (data === 'normal') {
      await callTelegramApi(botToken, 'answerCallbackQuery', { callback_query_id: cb.id });
      await sendMatchingDigest(c.env, chatId, userProf);
      return c.json({ ok: true });
    }

    if (data === 'pause' || data === 'resume') {
      const nextActive = data === 'resume';
      await sql`UPDATE alert_rules SET is_active = ${nextActive} WHERE user_id = ${userId}`;
      await callTelegramApi(botToken, 'answerCallbackQuery', {
        callback_query_id: cb.id,
        text: nextActive ? '▶️ Alertes réactivées' : '⏸️ Alertes mises en pause',
      });
      return c.json({ ok: true });
    }

    if (data === 'profil') {
      await callTelegramApi(botToken, 'answerCallbackQuery', { callback_query_id: cb.id });
      await sendProfileOverview(c.env, chatId, userProf);
      return c.json({ ok: true });
    }

    await callTelegramApi(botToken, 'answerCallbackQuery', { callback_query_id: cb.id });
    return c.json({ ok: true });
  }

  // 2. Handle Text Commands (/start, /link, /normal, /recherche, /profil, /pause, /resume, /unlink) & Free-Text Search
  const msg = update.message as
    | {
        text?: string;
        chat?: { id: number };
        from?: { id: number; username?: string };
      }
    | undefined;

  if (!msg?.chat?.id || !msg.text) return c.json({ ok: true });

  const chatId = String(msg.chat.id);
  const tgUsername = msg.from?.username ? `@${msg.from.username}` : null;
  const text = msg.text.trim();
  const linkMatch = text.match(/^\/(?:start|link)\s+([a-z0-9]{8,40})/i);

  if (linkMatch) {
    const token = linkMatch[1];
    const matched = (await sql`
      SELECT user_id, company_name, sector_ids, region_ids, source_codes
      FROM user_profiles
      WHERE telegram_link_token = ${token}
        AND telegram_link_expires_at > NOW()
      LIMIT 1
    `) as Array<Record<string, unknown>>;

    if (!matched.length) {
      await callTelegramApi(botToken, 'sendMessage', {
        chat_id: chatId,
        text:
          '<b>⚠️ Lien expiré ou invalide.</b>\n' +
          `Retournez dans <a href="${webUrl}/alerts">MARCH|IA → Alertes</a> et cliquez sur « Lier mon Telegram » pour générer un nouveau lien.`,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      });
      return c.json({ ok: true });
    }

    const u = matched[0];
    const uid = String(u.user_id);

    await sql`
      UPDATE user_profiles
      SET telegram_chat_id = NULL, telegram_username = NULL, telegram_linked_at = NULL
      WHERE telegram_chat_id = ${chatId} AND user_id != ${uid}
    `;

    await sql`
      UPDATE user_profiles
      SET telegram_chat_id = ${chatId},
          telegram_username = ${tgUsername},
          telegram_linked_at = NOW(),
          telegram_link_token = NULL,
          telegram_link_expires_at = NULL,
          updated_at = NOW()
      WHERE user_id = ${uid}
    `;

    await sql`
      UPDATE alert_rules
      SET channels = CASE
        WHEN 'telegram' = ANY(channels) THEN channels
        ELSE array_append(channels, 'telegram')
      END
      WHERE user_id = ${uid}
    `;

    const existingRules = await sql`SELECT id FROM alert_rules WHERE user_id = ${uid} LIMIT 1`;
    if (!existingRules.length) {
      await sql`
        INSERT INTO alert_rules (user_id, name, sector_ids, region_ids, source_codes, channels, use_profile_sectors)
        VALUES (
          ${uid},
          'Alerte Profil Entreprise',
          ${(u.sector_ids as number[]) || []},
          ${(u.region_ids as number[]) || []},
          ${(u.source_codes as string[]) || []},
          '{telegram,email}',
          TRUE
        )
      `;
    }

    await sendMainMenu(
      botToken,
      chatId,
      `<b>✅ Compte MARCH|IA lié avec succès !</b>\n` +
        TG_SEP +
        `\n• <b>Entreprise :</b> ${escHtml(String(u.company_name || 'Mon Entreprise'))}\n` +
        `• <b>Alertes :</b> Toutes les 3h sur vos critères (AO, BDC & rectificatifs)\n\n` +
        `💡 <i>Tapez <code>/normal</code>, <code>/profil</code> ou directement votre recherche (ex : <code>espaces verts</code>).</i>`,
      webUrl
    );
    return c.json({ ok: true });
  }

  const linkedRows = (await sql`
    SELECT * FROM user_profiles WHERE telegram_chat_id = ${chatId} LIMIT 1
  `) as Array<Record<string, unknown>>;
  const linkedProf = linkedRows[0];

  if (!linkedProf) {
    await callTelegramApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text:
        '<b>Bienvenue sur MARCH|IA 🇲🇦</b>\n\n' +
        `Pour connecter ce chat à votre compte entreprise et recevoir vos alertes personnalisées, ouvrez <a href="${webUrl}/alerts">MARCH|IA → Alertes</a> et cliquez sur <b>« Lier mon Telegram »</b>.`,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });
    return c.json({ ok: true });
  }

  const uid = String(linkedProf.user_id);

  if (text.startsWith('/normal')) {
    await sendMatchingDigest(c.env, chatId, linkedProf);
  } else if (text.startsWith('/pause')) {
    await sql`UPDATE alert_rules SET is_active = FALSE WHERE user_id = ${uid}`;
    await sendMainMenu(botToken, chatId, '<b>⏸️ Alertes mises en pause.</b> Utilisez /resume pour les réactiver.', webUrl);
  } else if (text.startsWith('/resume')) {
    await sql`UPDATE alert_rules SET is_active = TRUE WHERE user_id = ${uid}`;
    await sendMainMenu(botToken, chatId, '<b>▶️ Alertes réactivées.</b>', webUrl);
  } else if (text.startsWith('/unlink')) {
    await sql`
      UPDATE user_profiles
      SET telegram_chat_id = NULL,
          telegram_username = NULL,
          telegram_linked_at = NULL,
          telegram_link_token = NULL,
          telegram_link_expires_at = NULL,
          updated_at = NOW()
      WHERE user_id = ${uid}
    `;
    await callTelegramApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: '🔓 Compte Telegram délié de MARCH|IA.',
    });
  } else if (text.startsWith('/profil')) {
    await sendProfileOverview(c.env, chatId, linkedProf);
  } else if (text.startsWith('/recherche') || text.startsWith('/search')) {
    const q = text.replace(/^\/(?:recherche|search)\b/i, '').trim();
    await sendTextSearchResults(c.env, chatId, q);
  } else if (text.startsWith('/start') || text.startsWith('/help')) {
    await sendMainMenu(
      botToken,
      chatId,
      `<b>🤖 Bot MARCH|IA connecté</b> · ${escHtml(String(linkedProf.company_name || 'Mon Entreprise'))}\n` +
        TG_SEP +
        `\n• <code>/normal</code> — Top 5 marchés pour votre profil\n` +
        `• <code>/profil</code> — Secteurs &amp; règles actives\n` +
        `• Ou écrivez directement votre besoin (ex : <i>espaces verts</i>, <i>serveur Rabat</i>)`,
      webUrl
    );
  } else {
    await sendTextSearchResults(c.env, chatId, text);
  }

  return c.json({ ok: true });
});
