import { Hono } from 'hono';
import { getSql } from '../db';
import type { AppBindings, AppVariables } from '../env';
import { requireAuth, timingSafeEqualStr } from '../security';

export const telegramRouter = new Hono<{ Bindings: AppBindings; Variables: AppVariables }>();

let cachedBotUsername: string | null = null;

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

function fmtDateFr(iso: unknown): string {
  if (!iso) return 'Non précisée';
  const d = new Date(String(iso));
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString('fr-MA', { day: '2-digit', month: 'short', year: 'numeric' });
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
  const sourceCodes = Array.isArray(userProfile.source_codes) ? (userProfile.source_codes as string[]) : [];
  const minBudget = userProfile.min_budget_mad ? Number(userProfile.min_budget_mad) : null;
  const maxBudget = userProfile.max_budget_mad ? Number(userProfile.max_budget_mad) : null;

  const params: unknown[] = [];
  const conds: string[] = [
    `t.status IN ('open', 'modified')`,
    `(t.deadline_at IS NULL OR t.deadline_at >= NOW())`,
  ];

  if (sectorIds.length > 0) {
    params.push(sectorIds);
    conds.push(`EXISTS (
      SELECT 1 FROM tender_sectors ts
      JOIN sectors sec ON sec.id = ts.sector_id
      WHERE ts.tender_id = t.id
        AND (sec.id = ANY($${params.length}::int[]) OR sec.parent_id = ANY($${params.length}::int[]))
    )`);
  }
  if (regionIds.length > 0) {
    params.push(regionIds);
    conds.push(`t.region_id = ANY($${params.length}::int[])`);
  }
  if (sourceCodes.length > 0) {
    params.push(sourceCodes);
    conds.push(`src.code = ANY($${params.length}::text[])`);
  }
  if (minBudget !== null && minBudget > 0) {
    params.push(minBudget);
    conds.push(`COALESCE(t.estimation_mad, t.caution_mad * 20, 0) >= $${params.length}`);
  }
  if (maxBudget !== null && maxBudget > 0) {
    params.push(maxBudget);
    conds.push(`COALESCE(t.estimation_mad, t.caution_mad * 20, 0) <= $${params.length}`);
  }

  const querySql = `
    SELECT t.id, t.reference, t.title, t.tender_kind, t.buyer_name, t.deadline_at,
           t.estimation_mad, t.caution_mad, t.source_url,
           src.name AS source_name, r.name_fr AS region_name_fr
    FROM tenders t
    JOIN sources src ON src.id = t.source_id
    LEFT JOIN regions r ON r.id = t.region_id
    WHERE ${conds.join(' AND ')}
    ORDER BY (t.deadline_at IS NULL) ASC, t.deadline_at ASC, t.updated_at DESC
    LIMIT 5
  `;
  const rows = (await sql.query(querySql, params)) as Array<Record<string, unknown>>;

  if (!rows.length) {
    await sendMainMenu(
      botToken,
      chatId,
      'Aucun marché actif ne correspond exactement à vos critères actuels. Élargissez vos secteurs ou régions sur la plateforme.',
      webUrl
    );
    return;
  }

  await callTelegramApi(botToken, 'sendMessage', {
    chat_id: chatId,
    text: `<b>⚡ Top ${rows.length} marchés pour votre profil</b>\n<i>Cliquez sur « Suivre » pour les synchroniser avec Mes suivis sur le web :</i>`,
    parse_mode: 'HTML',
  });

  for (const row of rows) {
    const kindLabel = row.tender_kind === 'bdc' ? 'BDC' : row.tender_kind === 'donor' ? 'BAILLEUR' : 'AO';
    const refStr = row.reference ? ` · ${escHtml(String(row.reference))}` : '';
    const msg =
      `<b>[${kindLabel}] ${escHtml(String(row.source_name || ''))}${refStr}</b>\n` +
      `${escHtml(String(row.title || '').slice(0, 220))}\n` +
      `🏢 ${escHtml(String(row.buyer_name || 'Organisme public'))}${row.region_name_fr ? ` · 📍 ${escHtml(String(row.region_name_fr))}` : ''}\n` +
      `💰 Est. <b>${fmtMad(row.estimation_mad)}</b> · Caution <b>${fmtMad(row.caution_mad)}</b>\n` +
      `⏳ Clôture : <b>${fmtDateFr(row.deadline_at)}</b>`;

    const tid = String(row.id);
    await callTelegramApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: msg,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [
          [
            { text: '🔖 Suivre ce marché', callback_data: `save:${tid}` },
            { text: 'Portail officiel ↗', url: String(row.source_url || `${webUrl}/ao`) },
          ],
        ],
      },
    });
  }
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
    `<b>✅ Test de liaison MARCH|IA réussi</b>\n` +
      `Entreprise : <b>${escHtml(prof.company_name || 'Mon Entreprise')}</b>\n` +
      `Secteurs actifs : <b>${sectorCount || 'Tous'}</b>\n\n` +
      `Vous recevrez ici vos alertes sur mesure toutes les 3h.`,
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
      const rules = (await sql`SELECT name, is_active, channels FROM alert_rules WHERE user_id = ${userId}`) as Array<{
        name: string;
        is_active: boolean;
        channels: string[];
      }>;
      const rulesTxt = rules.length
        ? rules.map((r) => `• ${r.is_active ? '🟢' : '⏸️'} <b>${escHtml(r.name)}</b>`).join('\n')
        : 'Aucune règle personnalisée.';
      await sendMainMenu(
        botToken,
        chatId,
        `<b>📊 Profil MARCH|IA</b>\n` +
          `Entreprise : <b>${escHtml(String(userProf.company_name || 'Mon Entreprise'))}</b>\n` +
          `Secteurs : <b>${Array.isArray(userProf.sector_ids) ? userProf.sector_ids.length : 0}</b> · Régions : <b>${Array.isArray(userProf.region_ids) && userProf.region_ids.length ? userProf.region_ids.length : 'Toutes'}</b>\n\n` +
          `<b>Règles d’alertes :</b>\n${rulesTxt}`,
        webUrl
      );
      return c.json({ ok: true });
    }

    await callTelegramApi(botToken, 'answerCallbackQuery', { callback_query_id: cb.id });
    return c.json({ ok: true });
  }

  // 2. Handle Text Commands (/start, /link, /normal, /profil, /pause, /resume, /unlink)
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

    // Clear any previous association for this chatId before binding cleanly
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

    // Enable telegram channel automatically on user's alert rules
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
      `<b>✅ Compte MARCH|IA lié avec succès !</b>\n\n` +
        `Entreprise : <b>${escHtml(String(u.company_name || 'Mon Entreprise'))}</b>\n` +
        `Vous recevrez vos nouveaux appels d’offres, BDC et rectificatifs sur mesure ici toutes les 3h.\n\n` +
        `<i>Commandes rapides : /normal · /profil · /pause · /resume</i>`,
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
        '<b>Bienvenue sur le bot MARCH|IA 🇲🇦</b>\n\n' +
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
      SET telegram_chat_id = NULL, telegram_username = NULL, telegram_linked_at = NULL, updated_at = NOW()
      WHERE user_id = ${uid}
    `;
    await callTelegramApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: '🔓 Compte Telegram délié de MARCH|IA.',
    });
  } else if (text.startsWith('/profil')) {
    const rules = (await sql`SELECT name, is_active FROM alert_rules WHERE user_id = ${uid}`) as Array<{
      name: string;
      is_active: boolean;
    }>;
    const rulesTxt = rules.length
      ? rules.map((r) => `• ${r.is_active ? '🟢' : '⏸️'} <b>${escHtml(r.name)}</b>`).join('\n')
      : 'Aucune règle active.';
    await sendMainMenu(
      botToken,
      chatId,
      `<b>📊 Votre profil MARCH|IA</b>\nEntreprise : <b>${escHtml(String(linkedProf.company_name || 'Mon Entreprise'))}</b>\n\n${rulesTxt}`,
      webUrl
    );
  } else {
    await sendMainMenu(
      botToken,
      chatId,
      `<b>🤖 Bot MARCH|IA connecté</b> (${escHtml(String(linkedProf.company_name || 'Mon Entreprise'))})\nChoisissez une action ci-dessous :`,
      webUrl
    );
  }

  return c.json({ ok: true });
});
