import { Hono } from 'hono';
import { z } from 'zod';
import { getSql } from '../db';
import type { AppBindings, AppVariables } from '../env';
import { requireAuth } from '../security';

export const tendersRouter = new Hono<{ Bindings: AppBindings; Variables: AppVariables }>();

// Enforce verified authentication on all tender listings, details, and PV results
tendersRouter.use('/tenders', requireAuth);
tendersRouter.use('/tenders/*', requireAuth);
tendersRouter.use('/results', requireAuth);

const listQuerySchema = z.object({
  q: z.string().trim().max(200).optional(),
  sources: z.string().optional(),
  sectors: z.string().optional(),
  regions: z.string().optional(),
  provinces: z.string().optional(),
  kind: z.enum(['all', 'ao', 'bdc', 'donor', 'concession']).default('all'),
  minBudget: z.coerce.number().nonnegative().optional(),
  maxBudget: z.coerce.number().nonnegative().optional(),
  hideCancelled: z.enum(['true', 'false']).default('true'),
  includeExpired: z.enum(['true', 'false']).default('false'),
  exclusiveOnly: z.enum(['true', 'false']).default('false'),
  sort: z.enum(['deadline_asc', 'recent', 'budget_desc']).default('deadline_asc'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

function splitCsv(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** GET /api/facets — returns sources, 12 regions, 75 provinces, and hierarchical sectors with live counts */
tendersRouter.get('/facets', async (c) => {
  const sql = getSql(c.env);
  const [sources, regions, provinces, sectors] = await Promise.all([
    sql`
      SELECT s.code, s.name, s.tier, s.overlap_mode, s.base_url, s.last_synced_at,
             COUNT(DISTINCT ts.canonical_tender_id)::int AS tender_count
      FROM sources s
      LEFT JOIN tender_sources ts ON ts.source_id = s.id
      WHERE s.is_active = TRUE
      GROUP BY s.id
      ORDER BY s.tier, tender_count DESC, s.name
    `,
    sql`
      SELECT r.id, r.code, r.name_fr, r.name_ar,
             COUNT(t.id)::int AS tender_count
      FROM regions r
      LEFT JOIN tenders t ON t.region_id = r.id AND t.status IN ('open', 'modified') AND (t.deadline_at IS NULL OR t.deadline_at >= NOW())
      GROUP BY r.id
      ORDER BY r.name_fr
    `,
    sql`
      SELECT p.id, p.region_id, r.code AS region_code, p.code, p.name_fr, p.name_ar
      FROM provinces p
      JOIN regions r ON r.id = p.region_id
      ORDER BY p.name_fr
    `,
    sql`
      SELECT s.id, s.parent_id, p.code AS parent_code, s.code, s.kind, s.name_fr, s.name_ar,
             COUNT(DISTINCT ts.tender_id)::int AS tender_count
      FROM sectors s
      LEFT JOIN sectors p ON p.id = s.parent_id
      LEFT JOIN tender_sectors ts ON ts.sector_id = s.id
      GROUP BY s.id, p.code
      ORDER BY s.parent_id NULLS FIRST, s.name_fr
    `,
  ]);

  return c.json({ sources, regions, provinces, sectors });
});

/** GET /api/tenders — unified multi-source search + KPI summary */
tendersRouter.get('/tenders', async (c) => {
  const parsed = listQuerySchema.safeParse(c.req.query());
  if (!parsed.success) {
    return c.json({ error: 'Invalid query parameters', details: parsed.error.flatten() }, 400);
  }

  const p = parsed.data;
  const sourceCodes = splitCsv(p.sources);
  const sectorCodes = splitCsv(p.sectors);
  const regionCodes = splitCsv(p.regions);
  const provinceCodes = splitCsv(p.provinces);
  const qNorm = p.q
    ? p.q
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()
    : '';
  const offset = (p.page - 1) * p.pageSize;

  const sql = getSql(c.env);

  // Build parameterized query cleanly using positional params
  const params: unknown[] = [];
  const conds: string[] = [];

  if (p.hideCancelled === 'true') {
    conds.push(`t.status != 'cancelled'`);
  }
  if (p.includeExpired !== 'true') {
    conds.push(`t.status IN ('open', 'modified')`);
    conds.push(`(t.deadline_at IS NULL OR t.deadline_at >= NOW())`);
  }
  if (p.kind !== 'all') {
    params.push(p.kind);
    conds.push(`t.tender_kind = $${params.length}`);
  }
  if (p.exclusiveOnly === 'true') {
    conds.push(`src.overlap_mode = 'exclusive'`);
  }
  if (qNorm) {
    params.push(`%${qNorm}%`);
    const idx = params.length;
    conds.push(`(t.title_norm ILIKE $${idx} OR COALESCE(t.buyer_norm, '') ILIKE $${idx} OR COALESCE(t.reference, '') ILIKE $${idx})`);
  }
  if (sourceCodes.length > 0) {
    params.push(sourceCodes);
    conds.push(`EXISTS (
      SELECT 1 FROM tender_sources ts2
      JOIN sources s2 ON s2.id = ts2.source_id
      WHERE ts2.canonical_tender_id = t.id AND s2.code = ANY($${params.length}::text[])
    )`);
  }
  if (sectorCodes.length > 0) {
    params.push(sectorCodes);
    conds.push(`EXISTS (
      SELECT 1 FROM tender_sectors tsec
      JOIN sectors sec ON sec.id = tsec.sector_id
      LEFT JOIN sectors psec ON psec.id = sec.parent_id
      WHERE tsec.tender_id = t.id
        AND (sec.code = ANY($${params.length}::text[]) OR psec.code = ANY($${params.length}::text[]))
    )`);
  }
  if (regionCodes.length > 0) {
    params.push(regionCodes);
    conds.push(`r.code = ANY($${params.length}::text[])`);
  }
  if (provinceCodes.length > 0) {
    params.push(provinceCodes);
    conds.push(`pr.code = ANY($${params.length}::text[])`);
  }
  if (p.minBudget !== undefined) {
    params.push(p.minBudget);
    conds.push(`COALESCE(t.estimation_mad, t.caution_mad * 20, 0) >= $${params.length}`);
  }
  if (p.maxBudget !== undefined) {
    params.push(p.maxBudget);
    conds.push(`COALESCE(t.estimation_mad, t.caution_mad * 20, 0) <= $${params.length}`);
  }

  const whereSql = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const orderSql =
    p.sort === 'recent'
      ? `ORDER BY t.updated_at DESC, t.deadline_at ASC NULLS LAST`
      : p.sort === 'budget_desc'
      ? `ORDER BY COALESCE(t.estimation_mad, t.caution_mad * 20, 0) DESC, t.deadline_at ASC NULLS LAST`
      : `ORDER BY (t.deadline_at IS NULL) ASC, (t.deadline_at < NOW()) ASC, t.deadline_at ASC NULLS LAST, t.updated_at DESC`;

  const limitIdx = params.length + 1;
  const offsetIdx = params.length + 2;

  const listQuery = `
    SELECT
      t.id, t.reference, t.title, t.tender_kind, t.procedure_type,
      t.buyer_name, t.location_raw, t.published_at, t.deadline_at,
      t.estimation_mad, t.caution_mad, t.currency, t.status, t.source_url, t.lots_count,
      t.extra_json->>'qualification' AS qualification,
      t.extra_json->>'visite_lieux' AS visite_lieux,
      t.extra_json->>'delai_execution' AS delai_execution,
      t.extra_json->'lots_summary' AS lots_summary,
      src.code AS primary_source_code, src.name AS primary_source_name, src.overlap_mode,
      r.code AS region_code, r.name_fr AS region_name_fr, r.name_ar AS region_name_ar,
      pr.code AS province_code, pr.name_fr AS province_name_fr, pr.name_ar AS province_name_ar,
      COALESCE((
        SELECT json_agg(json_build_object('code', s2.code, 'name', s2.name, 'url', ts2.source_url))
        FROM tender_sources ts2
        JOIN sources s2 ON s2.id = ts2.source_id
        WHERE ts2.canonical_tender_id = t.id
      ), '[]'::json) AS linked_sources,
      COALESCE((
        SELECT json_agg(json_build_object('code', sec.code, 'name_fr', sec.name_fr, 'name_ar', sec.name_ar))
        FROM tender_sectors tsec
        JOIN sectors sec ON sec.id = tsec.sector_id
        WHERE tsec.tender_id = t.id
      ), '[]'::json) AS sectors
    FROM tenders t
    JOIN sources src ON src.id = t.source_id
    LEFT JOIN regions r ON r.id = t.region_id
    LEFT JOIN provinces pr ON pr.id = t.province_id
    ${whereSql}
    ${orderSql}
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `;

  const countQuery = `
    SELECT COUNT(*)::int AS total
    FROM tenders t
    JOIN sources src ON src.id = t.source_id
    LEFT JOIN regions r ON r.id = t.region_id
    LEFT JOIN provinces pr ON pr.id = t.province_id
    ${whereSql}
  `;

  const [rows, countRows, kpiRows] = await Promise.all([
    sql.query(listQuery, [...params, p.pageSize, offset]),
    sql.query(countQuery, params),
    sql`
      SELECT
        COUNT(*) FILTER (WHERE t.status IN ('open', 'modified') AND (t.deadline_at IS NULL OR t.deadline_at >= NOW()))::int AS open_count,
        COUNT(*) FILTER (WHERE src.overlap_mode = 'exclusive' AND t.status IN ('open', 'modified') AND (t.deadline_at IS NULL OR t.deadline_at >= NOW()))::int AS exclusive_count,
        COUNT(*) FILTER (WHERE t.deadline_at BETWEEN NOW() AND NOW() + INTERVAL '7 days' AND t.status IN ('open', 'modified'))::int AS closing_week,
        COALESCE(SUM(t.estimation_mad) FILTER (WHERE t.status IN ('open', 'modified') AND (t.deadline_at IS NULL OR t.deadline_at >= NOW())), 0)::numeric AS total_estimation_mad
      FROM tenders t
      JOIN sources src ON src.id = t.source_id
      WHERE (${p.kind} = 'all' OR t.tender_kind = ${p.kind})
    `,
  ]);

  return c.json({
    items: rows,
    total: (countRows[0] as { total: number })?.total ?? 0,
    page: p.page,
    pageSize: p.pageSize,
    kpi: kpiRows[0],
  });
});

/** GET /api/tenders/:id — full detail + versions + documents + offers + scoped P25-P75 benchmark */
tendersRouter.get('/tenders/:id', async (c) => {
  const id = c.req.param('id');
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return c.json({ error: 'Invalid tender UUID' }, 400);
  }
  const sql = getSql(c.env);

  const tenderRows = await sql`
    SELECT t.*,
           t.extra_json->>'qualification' AS qualification,
           t.extra_json->>'visite_lieux' AS visite_lieux,
           t.extra_json->>'delai_execution' AS delai_execution,
           t.extra_json->'lots_summary' AS lots_summary,
           src.code AS primary_source_code, src.name AS primary_source_name, src.overlap_mode,
           r.code AS region_code, r.name_fr AS region_name_fr, r.name_ar AS region_name_ar,
           pr.code AS province_code, pr.name_fr AS province_name_fr, pr.name_ar AS province_name_ar
    FROM tenders t
    JOIN sources src ON src.id = t.source_id
    LEFT JOIN regions r ON r.id = t.region_id
    LEFT JOIN provinces pr ON pr.id = t.province_id
    WHERE t.id = ${id}::uuid
    LIMIT 1
  `;

  if (!tenderRows.length) {
    return c.json({ error: 'Tender not found' }, 404);
  }

  const [linkedSources, versions, documents, offers, sectors, benchmarkRows] = await Promise.all([
    sql`
      SELECT s.code, s.name, ts.external_id, ts.source_url AS url, ts.is_primary
      FROM tender_sources ts
      JOIN sources s ON s.id = ts.source_id
      WHERE ts.canonical_tender_id = ${id}::uuid
      ORDER BY ts.is_primary DESC, s.name
    `,
    sql`
      SELECT version_no, change_type, diff_json, detected_at
      FROM tender_versions
      WHERE tender_id = ${id}::uuid
      ORDER BY version_no DESC
    `,
    sql`
      SELECT id, doc_type, title, source_url, r2_key, mime_type, size_bytes, page_count
      FROM tender_documents
      WHERE tender_id = ${id}::uuid
      ORDER BY id
    `,
    sql`
      SELECT lot_no, bidder_name, statut_enveloppe_1, statut_technique, statut_financier,
             offre_avant_mad, offre_apres_mad, is_winner, rang, ex_aequo, award_date
      FROM tender_offers
      WHERE tender_id = ${id}::uuid
      ORDER BY lot_no, rang NULLS LAST, offre_apres_mad NULLS LAST
    `,
    sql`
      SELECT sec.code, sec.kind, sec.name_fr, sec.name_ar, tsec.confidence
      FROM tender_sectors tsec
      JOIN sectors sec ON sec.id = tsec.sector_id
      WHERE tsec.tender_id = ${id}::uuid
      ORDER BY tsec.confidence DESC
    `,
    sql`
      SELECT
        COUNT(*)::int AS sample_count,
        percentile_cont(0.25) WITHIN GROUP (ORDER BY COALESCE(t2.estimation_mad, t2.caution_mad * 20)) AS p25,
        percentile_cont(0.50) WITHIN GROUP (ORDER BY COALESCE(t2.estimation_mad, t2.caution_mad * 20)) AS p50,
        percentile_cont(0.75) WITHIN GROUP (ORDER BY COALESCE(t2.estimation_mad, t2.caution_mad * 20)) AS p75
      FROM tenders t2
      WHERE COALESCE(t2.estimation_mad, t2.caution_mad * 20) > 0
        AND t2.tender_kind = (SELECT tender_kind FROM tenders WHERE id = ${id}::uuid)
        AND EXISTS (
          SELECT 1 FROM tender_sectors ts1
          JOIN tender_sectors ts2 ON ts2.sector_id = ts1.sector_id
          WHERE ts1.tender_id = ${id}::uuid AND ts2.tender_id = t2.id
        )
    `,
  ]);

  return c.json({
    tender: tenderRows[0],
    linked_sources: linkedSources,
    versions,
    documents,
    offers,
    sectors,
    benchmark: benchmarkRows[0] ?? null,
  });
});

function guessMimeType(url: string, headerType?: string | null, title?: string): string {
  const cleanHeader = headerType?.split(';')[0]?.trim().toLowerCase();
  if (cleanHeader && cleanHeader !== 'application/octet-stream') {
    return cleanHeader;
  }
  const probe = `${url} ${title || ''}`.toLowerCase();
  if (probe.includes('.pdf')) return 'application/pdf';
  if (probe.includes('.zip')) return 'application/zip';
  if (probe.includes('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (probe.includes('.xls')) return 'application/vnd.ms-excel';
  if (probe.includes('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (probe.includes('.doc')) return 'application/msword';
  return 'application/octet-stream';
}

function buildSafeFilename(title: string | null | undefined, docId: number, mime: string, sourceUrl: string): string {
  const base = String(title || `document-${docId}`)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || `document-${docId}`;

  if (/\.[a-z0-9]{2,5}$/i.test(base)) return base;
  if (mime === 'application/pdf' || /\.pdf(\?|$)/i.test(sourceUrl)) return `${base}.pdf`;
  if (mime === 'application/zip' || /\.zip(\?|$)/i.test(sourceUrl)) return `${base}.zip`;
  if (mime.includes('spreadsheetml') || /\.xlsx(\?|$)/i.test(sourceUrl)) return `${base}.xlsx`;
  if (mime.includes('wordprocessingml') || /\.docx(\?|$)/i.test(sourceUrl)) return `${base}.docx`;
  return base;
}

/** GET /api/tenders/:id/documents/:docId/download — lazy R2-cached DCE/Avis document download */
tendersRouter.get('/tenders/:id/documents/:docId/download', async (c) => {
  const id = c.req.param('id');
  const docIdRaw = c.req.param('docId');
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return c.json({ error: 'Invalid tender UUID' }, 400);
  }
  if (!/^\d+$/.test(docIdRaw)) {
    return c.json({ error: 'Invalid document ID' }, 400);
  }
  const docId = Number(docIdRaw);
  const sql = getSql(c.env);

  const docRows = await sql`
    SELECT id, tender_id, doc_type, title, source_url, r2_key, mime_type, size_bytes
    FROM tender_documents
    WHERE id = ${docId} AND tender_id = ${id}::uuid
    LIMIT 1
  `;
  if (!docRows.length) {
    return c.json({ error: 'Document not found' }, 404);
  }
  const doc = docRows[0] as {
    id: number;
    tender_id: string;
    doc_type: string;
    title: string;
    source_url: string;
    r2_key: string | null;
    mime_type: string | null;
    size_bytes: number | null;
  };

  if (!doc.source_url || !/^https?:\/\//i.test(doc.source_url)) {
    return c.json({ error: 'Document source URL unavailable' }, 404);
  }

  const bucket = c.env.DCE_BUCKET;
  const fallbackMime = guessMimeType(doc.source_url, doc.mime_type, doc.title);
  const safeName = buildSafeFilename(doc.title, doc.id, fallbackMime, doc.source_url);

  if (doc.r2_key && bucket) {
    try {
      const cached = await bucket.get(doc.r2_key);
      if (cached) {
        const mime = doc.mime_type || cached.httpMetadata?.contentType || fallbackMime;
        return new Response(cached.body as unknown as BodyInit, {
          status: 200,
          headers: {
            'Content-Type': mime,
            'Content-Disposition': `attachment; filename="${safeName}"`,
            'Cache-Control': 'private, max-age=3600',
            'X-Marchia-Cache': 'HIT',
          },
        });
      }
    } catch {
      // Fall through to upstream fetch if R2 read fails
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(doc.source_url, {
      signal: AbortSignal.timeout(25_000),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'application/pdf,application/zip,application/octet-stream,*/*',
      },
    });
  } catch (err) {
    return c.json(
      { error: 'Upstream document fetch timed out or failed', detail: String(err), source_url: doc.source_url },
      502
    );
  }

  if (!upstream.ok) {
    return c.json(
      { error: 'Upstream document returned error', status: upstream.status, source_url: doc.source_url },
      502
    );
  }

  const buf = await upstream.arrayBuffer();
  const mime = guessMimeType(doc.source_url, upstream.headers.get('content-type'), doc.title);
  const finalName = buildSafeFilename(doc.title, doc.id, mime, doc.source_url);
  const sizeBytes = buf.byteLength;

  if (bucket && sizeBytes > 0) {
    const r2Key = `dce/${id}/${docId}/${finalName}`;
    try {
      await bucket.put(r2Key, buf, { httpMetadata: { contentType: mime } });
      await sql`
        UPDATE tender_documents
        SET r2_key = ${r2Key}, size_bytes = ${sizeBytes}, mime_type = ${mime}
        WHERE id = ${docId} AND tender_id = ${id}::uuid
      `;
    } catch {
      // Non-fatal if lazy cache write fails; still stream bytes to user
    }
  }

  return new Response(buf, {
    status: 200,
    headers: {
      'Content-Type': mime,
      'Content-Disposition': `attachment; filename="${finalName}"`,
      'Content-Length': String(sizeBytes),
      'Cache-Control': 'private, max-age=3600',
      'X-Marchia-Cache': 'MISS',
    },
  });
});

/** GET /api/results — awarded / PV tenders */
tendersRouter.get('/results', async (c) => {
  const sql = getSql(c.env);
  const rows = await sql`
    SELECT t.id, t.reference, t.title, t.buyer_name, t.status, t.estimation_mad, t.currency, t.source_url,
           src.code AS source_code, src.name AS source_name,
           COALESCE((
             SELECT json_agg(
               json_build_object('bidder_name', o.bidder_name, 'amount', o.offre_apres_mad, 'is_winner', o.is_winner, 'award_date', o.award_date)
               ORDER BY o.is_winner DESC, o.rang NULLS LAST, o.offre_apres_mad NULLS LAST
             )
             FROM tender_offers o WHERE o.tender_id = t.id
           ), '[]'::json) AS offers
    FROM tenders t
    JOIN sources src ON src.id = t.source_id
    WHERE t.status IN ('awarded', 'unsuccessful')
       OR EXISTS (SELECT 1 FROM tender_offers o WHERE o.tender_id = t.id)
    ORDER BY t.updated_at DESC
    LIMIT 50
  `;
  return c.json({ items: rows });
});
