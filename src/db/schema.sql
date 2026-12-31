-- Marchia PostgreSQL Schema (Neon PostgreSQL)
-- Source-agnostic normalized catalog for Moroccan public procurement

CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Sources (Portal Registry)
CREATE TABLE IF NOT EXISTS sources (
    id              SERIAL PRIMARY KEY,
    code            TEXT NOT NULL UNIQUE,
    name            TEXT NOT NULL,
    tier            TEXT NOT NULL, -- 'T1', 'T2', 'T3', 'T4'
    base_url        TEXT NOT NULL,
    overlap_mode    TEXT NOT NULL DEFAULT 'independent', -- 'primary', 'exclusive', 'hybrid', 'delegated'
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_synced_at  TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Morocco Geography: 12 Regions & 75 Provinces / Prefectures
CREATE TABLE IF NOT EXISTS regions (
    id          SERIAL PRIMARY KEY,
    code        TEXT NOT NULL UNIQUE,
    name_fr     TEXT NOT NULL,
    name_ar     TEXT NOT NULL,
    aliases     JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE IF NOT EXISTS provinces (
    id          SERIAL PRIMARY KEY,
    region_id   INTEGER NOT NULL REFERENCES regions(id) ON DELETE CASCADE,
    code        TEXT NOT NULL UNIQUE,
    name_fr     TEXT NOT NULL,
    name_ar     TEXT NOT NULL,
    aliases     JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_provinces_region ON provinces(region_id);

-- 3. Hierarchical Sector Taxonomy (AO Domaines, Qualifications & BDC Natures)
CREATE TABLE IF NOT EXISTS sectors (
    id          SERIAL PRIMARY KEY,
    parent_id   INTEGER REFERENCES sectors(id) ON DELETE CASCADE,
    code        TEXT NOT NULL UNIQUE,
    kind        TEXT NOT NULL, -- 'group' | 'domaine' | 'nature_bdc' | 'qualification'
    name_fr     TEXT NOT NULL,
    name_ar     TEXT,
    keywords    JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_sectors_parent ON sectors(parent_id);
CREATE INDEX IF NOT EXISTS idx_sectors_kind ON sectors(kind);

-- 4. Canonical Normalized Tenders (Zero Portal-Specific Columns)
CREATE TABLE IF NOT EXISTS tenders (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_id           INTEGER NOT NULL REFERENCES sources(id) ON DELETE RESTRICT,
    external_id         TEXT NOT NULL,
    fingerprint         TEXT NOT NULL,
    tender_kind         TEXT NOT NULL DEFAULT 'ao', -- 'ao' | 'bdc' | 'donor' | 'concession'
    procedure_type      TEXT,
    reference           TEXT,
    title               TEXT NOT NULL,
    title_norm          TEXT NOT NULL,
    buyer_name          TEXT,
    buyer_norm          TEXT,
    region_id           INTEGER REFERENCES regions(id),
    province_id         INTEGER REFERENCES provinces(id),
    location_raw        TEXT,
    published_at        TIMESTAMPTZ,
    deadline_at         TIMESTAMPTZ,
    estimation_mad      NUMERIC(15, 2),
    caution_mad         NUMERIC(15, 2),
    currency            TEXT NOT NULL DEFAULT 'MAD',
    status              TEXT NOT NULL DEFAULT 'open', -- 'open' | 'modified' | 'cancelled' | 'awarded' | 'closed' | 'unsuccessful'
    source_url          TEXT NOT NULL,
    lots_count          INTEGER NOT NULL DEFAULT 1,
    extra_json          JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (source_id, external_id)
);

CREATE INDEX IF NOT EXISTS idx_tenders_fingerprint ON tenders(fingerprint);
CREATE INDEX IF NOT EXISTS idx_tenders_status_deadline ON tenders(status, deadline_at);
CREATE INDEX IF NOT EXISTS idx_tenders_region ON tenders(region_id);
CREATE INDEX IF NOT EXISTS idx_tenders_province ON tenders(province_id);
CREATE INDEX IF NOT EXISTS idx_tenders_kind ON tenders(tender_kind);
CREATE INDEX IF NOT EXISTS idx_tenders_title_trgm ON tenders USING gin (title_norm gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_tenders_buyer_trgm ON tenders USING gin (buyer_norm gin_trgm_ops);

-- 5. Cross-Portal Deduplication Links
CREATE TABLE IF NOT EXISTS tender_sources (
    id                  SERIAL PRIMARY KEY,
    canonical_tender_id UUID NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
    source_id           INTEGER NOT NULL REFERENCES sources(id) ON DELETE RESTRICT,
    external_id         TEXT NOT NULL,
    source_url          TEXT NOT NULL,
    is_primary          BOOLEAN NOT NULL DEFAULT FALSE,
    extra_json          JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (source_id, external_id)
);

CREATE INDEX IF NOT EXISTS idx_tender_sources_canonical ON tender_sources(canonical_tender_id);

-- 6. Tender Versions (Rectificatifs, Reports, Cancellations Diffing)
CREATE TABLE IF NOT EXISTS tender_versions (
    id              SERIAL PRIMARY KEY,
    tender_id       UUID NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
    version_no      INTEGER NOT NULL,
    change_type     TEXT NOT NULL DEFAULT 'initial', -- 'initial' | 'rectificatif' | 'report' | 'annulation'
    diff_json       JSONB NOT NULL DEFAULT '{}'::jsonb,
    snapshot_hash   TEXT NOT NULL,
    detected_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tender_id, version_no)
);

-- 7. Tender Documents & Lazy R2 Cache
CREATE TABLE IF NOT EXISTS tender_documents (
    id              SERIAL PRIMARY KEY,
    tender_id       UUID NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
    doc_type        TEXT NOT NULL DEFAULT 'dce', -- 'avis' | 'dce' | 'cps' | 'bpu' | 'pv' | 'result' | 'modificatif'
    title           TEXT NOT NULL,
    source_url      TEXT NOT NULL,
    r2_key          TEXT,
    mime_type       TEXT,
    size_bytes      BIGINT,
    page_count      INTEGER,
    text_extracted  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tender_id, source_url)
);

-- 8. Tender Offers / PV & Award Results (Powers P25-P75 & Decree P=(s+m)/2)
CREATE TABLE IF NOT EXISTS tender_offers (
    id                  SERIAL PRIMARY KEY,
    tender_id           UUID NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
    lot_no              TEXT NOT NULL DEFAULT '1',
    bidder_name         TEXT NOT NULL,
    statut_enveloppe_1  TEXT,
    statut_technique    TEXT,
    statut_financier    TEXT,
    offre_avant_mad     NUMERIC(15, 2),
    offre_apres_mad     NUMERIC(15, 2),
    is_winner           BOOLEAN NOT NULL DEFAULT FALSE,
    rang                INTEGER,
    ex_aequo            BOOLEAN NOT NULL DEFAULT FALSE,
    award_date          DATE,
    extra_json          JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tender_offers_tender ON tender_offers(tender_id);

-- 9. Tender <-> Sector Mapping
CREATE TABLE IF NOT EXISTS tender_sectors (
    tender_id   UUID NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
    sector_id   INTEGER NOT NULL REFERENCES sectors(id) ON DELETE CASCADE,
    confidence  REAL NOT NULL DEFAULT 1.0,
    PRIMARY KEY (tender_id, sector_id)
);

CREATE INDEX IF NOT EXISTS idx_tender_sectors_sector ON tender_sectors(sector_id);

-- 10. User Onboarding Profiles, Saved Pipeline & Alert Rules (Law n° 09-08)
CREATE TABLE IF NOT EXISTS user_profiles (
    user_id             TEXT PRIMARY KEY, -- Neon Auth user sub
    company_name        TEXT,
    phone               TEXT,
    preferred_lang      TEXT NOT NULL DEFAULT 'fr',
    sector_ids          INTEGER[] NOT NULL DEFAULT '{}',
    region_ids          INTEGER[] NOT NULL DEFAULT '{}',
    province_ids        INTEGER[] NOT NULL DEFAULT '{}',
    source_codes        TEXT[] NOT NULL DEFAULT '{}',
    tender_kinds        TEXT[] NOT NULL DEFAULT '{ao,bdc}',
    min_budget_mad      NUMERIC(15, 2),
    max_budget_mad      NUMERIC(15, 2),
    ai_preferences      JSONB NOT NULL DEFAULT '{}'::jsonb,
    consent_law_0908    BOOLEAN NOT NULL DEFAULT FALSE,
    consent_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_items (
    id          SERIAL PRIMARY KEY,
    user_id     TEXT NOT NULL,
    tender_id   UUID NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
    stage       TEXT NOT NULL DEFAULT 'to_study', -- 'to_study' | 'preparing' | 'submitted' | 'awarded' | 'archived'
    notes       TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, tender_id)
);

CREATE TABLE IF NOT EXISTS alert_rules (
    id                  SERIAL PRIMARY KEY,
    user_id             TEXT NOT NULL,
    name                TEXT NOT NULL,
    query_text          TEXT,
    sector_ids          INTEGER[] NOT NULL DEFAULT '{}',
    region_ids          INTEGER[] NOT NULL DEFAULT '{}',
    source_codes        TEXT[] NOT NULL DEFAULT '{}',
    min_budget_mad      NUMERIC(15, 2),
    max_budget_mad      NUMERIC(15, 2),
    channels            TEXT[] NOT NULL DEFAULT '{email}',
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    last_triggered_at   TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. AI Assistant Conversations & Lazy CPS Document Chunks
CREATE TABLE IF NOT EXISTS ai_conversations (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     TEXT NOT NULL,
    title       TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_messages (
    id              BIGSERIAL PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
    role            TEXT NOT NULL, -- 'user' | 'assistant'
    content         TEXT NOT NULL,
    cited_tender_ids UUID[] NOT NULL DEFAULT '{}',
    tool_calls_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tender_doc_chunks (
    id          BIGSERIAL PRIMARY KEY,
    document_id INTEGER NOT NULL REFERENCES tender_documents(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    page_no     INTEGER,
    content     TEXT NOT NULL,
    embedding   vector(768),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (document_id, chunk_index)
);

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS ai_preferences JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS phone TEXT;

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS telegram_chat_id TEXT;

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS telegram_username TEXT;

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS telegram_linked_at TIMESTAMPTZ;

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS telegram_link_token TEXT;

ALTER TABLE user_profiles
    ADD COLUMN IF NOT EXISTS telegram_link_expires_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_user_profiles_tg_chat
    ON user_profiles(telegram_chat_id)
    WHERE telegram_chat_id IS NOT NULL;

ALTER TABLE alert_rules
    ADD COLUMN IF NOT EXISTS tender_kinds TEXT[] NOT NULL DEFAULT '{ao,bdc}';

ALTER TABLE alert_rules
    ADD COLUMN IF NOT EXISTS max_caution_mad NUMERIC(15, 2);

ALTER TABLE alert_rules
    ADD COLUMN IF NOT EXISTS min_days_left INTEGER NOT NULL DEFAULT 1;

ALTER TABLE alert_rules
    ADD COLUMN IF NOT EXISTS notify_on_new BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE alert_rules
    ADD COLUMN IF NOT EXISTS notify_on_rectificatif BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE alert_rules
    ADD COLUMN IF NOT EXISTS exclude_keywords TEXT[] NOT NULL DEFAULT '{}';

ALTER TABLE alert_rules
    ADD COLUMN IF NOT EXISTS use_profile_sectors BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS notification_logs (
    id              BIGSERIAL PRIMARY KEY,
    alert_rule_id   INTEGER NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
    tender_id       UUID NOT NULL REFERENCES tenders(id) ON DELETE CASCADE,
    event_key       TEXT NOT NULL DEFAULT 'new',
    channel         TEXT NOT NULL DEFAULT 'telegram',
    status          TEXT NOT NULL DEFAULT 'sent',
    error_message   TEXT,
    sent_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (alert_rule_id, tender_id, event_key, channel)
);

CREATE INDEX IF NOT EXISTS idx_notification_logs_rule
    ON notification_logs(alert_rule_id, sent_at DESC);
