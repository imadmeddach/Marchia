import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../db';
import type { AppBindings, AppVariables } from '../env';
import { requireAuth, verifyTurnstile } from '../security';

export const userRouter = new Hono<{ Bindings: AppBindings; Variables: AppVariables }>();

userRouter.use('*', requireAuth);

const profileSchema = z.object({
  company_name: z.string().trim().max(160).optional(),
  phone: z.string().trim().max(32).optional(),
  preferred_lang: z.enum(['fr', 'ar']).default('fr'),
  sector_ids: z.array(z.number().int().positive()).max(50).default([]),
  region_ids: z.array(z.number().int().positive()).max(12).default([]),
  province_ids: z.array(z.number().int().positive()).max(75).default([]),
  source_codes: z.array(z.string().trim().max(32)).max(30).default([]),
  tender_kinds: z.array(z.enum(['ao', 'bdc', 'donor', 'concession'])).default(['ao', 'bdc']),
  min_budget_mad: z.number().nonnegative().nullable().optional(),
  max_budget_mad: z.number().nonnegative().nullable().optional(),
  consent_law_0908: z.boolean(),
  turnstile_token: z.string().optional(),
  auto_create_alert: z.boolean().default(true),
  alert_channels: z.array(z.enum(['email', 'whatsapp', 'telegram'])).default(['email']),
});

userRouter.get('/profile', async (c) => {
  const userId = c.get('userId')!;
  const sql = getSql(c.env);
  const rows = await sql`SELECT * FROM user_profiles WHERE user_id = ${userId} LIMIT 1`;
  return c.json({ profile: rows[0] ?? null });
});

userRouter.put('/profile', async (c) => {
  const userId = c.get('userId')!;
  const body = await c.req.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'Invalid profile payload', details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;
  if (!d.consent_law_0908) {
    return c.json({ error: 'Law 09-08 privacy consent is required' }, 400);
  }

  if (c.env.TURNSTILE_SECRET_KEY) {
    const turnstileOk = await verifyTurnstile(
      d.turnstile_token,
      c.env.TURNSTILE_SECRET_KEY,
      c.req.header('CF-Connecting-IP'),
      c.env.APP_ENV
    );
    if (!turnstileOk) {
      return c.json({ error: 'Security verification failed' }, 403);
    }
  }

  const sql = getSql(c.env);
  const rows = await sql`
    INSERT INTO user_profiles (
      user_id, company_name, phone, preferred_lang, sector_ids, region_ids, province_ids,
      source_codes, tender_kinds, min_budget_mad, max_budget_mad, consent_law_0908, consent_at
    ) VALUES (
      ${userId}, ${d.company_name ?? null}, ${d.phone ?? null}, ${d.preferred_lang}, ${d.sector_ids},
      ${d.region_ids}, ${d.province_ids}, ${d.source_codes}, ${d.tender_kinds},
      ${d.min_budget_mad ?? null}, ${d.max_budget_mad ?? null}, TRUE, NOW()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      company_name = EXCLUDED.company_name,
      phone = COALESCE(EXCLUDED.phone, user_profiles.phone),
      preferred_lang = EXCLUDED.preferred_lang,
      sector_ids = EXCLUDED.sector_ids,
      region_ids = EXCLUDED.region_ids,
      province_ids = EXCLUDED.province_ids,
      source_codes = EXCLUDED.source_codes,
      tender_kinds = EXCLUDED.tender_kinds,
      min_budget_mad = EXCLUDED.min_budget_mad,
      max_budget_mad = EXCLUDED.max_budget_mad,
      consent_law_0908 = TRUE,
      consent_at = COALESCE(user_profiles.consent_at, NOW()),
      updated_at = NOW()
    RETURNING *
  `;

  if (d.auto_create_alert && (d.sector_ids.length > 0 || d.region_ids.length > 0)) {
    const existingAlerts = await sql`SELECT id FROM alert_rules WHERE user_id = ${userId} LIMIT 1`;
    if (!existingAlerts.length) {
      await sql`
        INSERT INTO alert_rules (user_id, name, sector_ids, region_ids, source_codes, min_budget_mad, max_budget_mad, channels)
        VALUES (${userId}, 'Alerte Profil Entreprise', ${d.sector_ids}, ${d.region_ids}, ${d.source_codes}, ${d.min_budget_mad ?? null}, ${d.max_budget_mad ?? null}, ${d.alert_channels})
      `;
    }
  }

  return c.json({ profile: rows[0] });
});

userRouter.get('/saved', async (c) => {
  const userId = c.get('userId')!;
  const sql = getSql(c.env);
  const items = await sql`
    SELECT s.id, s.tender_id, s.stage, s.notes, s.updated_at,
           t.reference, t.title, t.buyer_name, t.deadline_at, t.estimation_mad, t.caution_mad, t.status, t.source_url,
           src.code AS source_code, src.name AS source_name
    FROM saved_items s
    JOIN tenders t ON t.id = s.tender_id
    JOIN sources src ON src.id = t.source_id
    WHERE s.user_id = ${userId}
    ORDER BY s.updated_at DESC
  `;
  return c.json({ items });
});

const savedSchema = z.object({
  tender_id: z.string().uuid(),
  stage: z.enum(['to_study', 'preparing', 'submitted', 'awarded', 'archived']).default('to_study'),
  notes: z.string().max(2000).optional(),
});

userRouter.post('/saved', async (c) => {
  const userId = c.get('userId')!;
  const parsed = savedSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid saved item payload' }, 400);
  }
  const { tender_id, stage, notes } = parsed.data;
  const sql = getSql(c.env);
  const rows = await sql`
    INSERT INTO saved_items (user_id, tender_id, stage, notes)
    VALUES (${userId}, ${tender_id}::uuid, ${stage}, ${notes ?? null})
    ON CONFLICT (user_id, tender_id) DO UPDATE SET
      stage = EXCLUDED.stage,
      notes = COALESCE(EXCLUDED.notes, saved_items.notes),
      updated_at = NOW()
    RETURNING *
  `;
  return c.json({ item: rows[0] });
});

userRouter.delete('/saved/:tenderId', async (c) => {
  const userId = c.get('userId')!;
  const tenderId = c.req.param('tenderId');
  if (!/^[0-9a-f-]{36}$/i.test(tenderId)) {
    return c.json({ error: 'Invalid tender UUID' }, 400);
  }
  const sql = getSql(c.env);
  await sql`DELETE FROM saved_items WHERE user_id = ${userId} AND tender_id = ${tenderId}::uuid`;
  return c.json({ deleted: true });
});

userRouter.get('/alerts', async (c) => {
  const userId = c.get('userId')!;
  const sql = getSql(c.env);
  const items = await sql`SELECT * FROM alert_rules WHERE user_id = ${userId} ORDER BY created_at DESC`;
  return c.json({ items });
});

const alertSchema = z.object({
  name: z.string().trim().min(2).max(120),
  query_text: z.string().trim().max(200).optional(),
  sector_ids: z.array(z.number().int().positive()).default([]),
  region_ids: z.array(z.number().int().positive()).default([]),
  source_codes: z.array(z.string().trim()).default([]),
  min_budget_mad: z.number().nonnegative().nullable().optional(),
  max_budget_mad: z.number().nonnegative().nullable().optional(),
  channels: z.array(z.enum(['email', 'whatsapp', 'telegram'])).default(['email']),
});

userRouter.post('/alerts', async (c) => {
  const userId = c.get('userId')!;
  const parsed = alertSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return c.json({ error: 'Invalid alert payload', details: parsed.error.flatten() }, 400);
  }
  const d = parsed.data;
  const sql = getSql(c.env);
  const rows = await sql`
    INSERT INTO alert_rules (user_id, name, query_text, sector_ids, region_ids, source_codes, min_budget_mad, max_budget_mad, channels)
    VALUES (${userId}, ${d.name}, ${d.query_text ?? null}, ${d.sector_ids}, ${d.region_ids}, ${d.source_codes}, ${d.min_budget_mad ?? null}, ${d.max_budget_mad ?? null}, ${d.channels})
    RETURNING *
  `;
  return c.json({ item: rows[0] }, 201);
});

userRouter.delete('/alerts/:id', async (c) => {
  const userId = c.get('userId')!;
  const alertId = Number(c.req.param('id'));
  if (!Number.isInteger(alertId) || alertId <= 0) {
    return c.json({ error: 'Invalid alert ID' }, 400);
  }
  const sql = getSql(c.env);
  await sql`DELETE FROM alert_rules WHERE id = ${alertId} AND user_id = ${userId}`;
  return c.json({ deleted: true });
});

/** DELETE /api/account — Morocco Law n° 09-08 self-service data erasure (/suppression-compte) */
userRouter.delete('/account', async (c) => {
  const userId = c.get('userId')!;
  const sql = getSql(c.env);
  await Promise.all([
    sql`DELETE FROM ai_conversations WHERE user_id = ${userId}`,
    sql`DELETE FROM alert_rules WHERE user_id = ${userId}`,
    sql`DELETE FROM saved_items WHERE user_id = ${userId}`,
    sql`DELETE FROM user_profiles WHERE user_id = ${userId}`,
  ]);
  return c.json({ deleted: true, law: '09-08' });
});
