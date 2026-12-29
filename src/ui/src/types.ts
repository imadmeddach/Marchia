export type Lang = 'fr' | 'ar';
export type ViewKey =
  | 'home'
  | 'ao'
  | 'bdc'
  | 'normal'
  | 'assistant'
  | 'ai-settings'
  | 'results'
  | 'saved'
  | 'alerts'
  | 'sources'
  | 'auth'
  | 'privacy'
  | 'delete-account';

export interface LinkedSource {
  code: string;
  name: string;
  url: string;
  is_primary?: boolean;
}

export interface SectorTag {
  code: string;
  kind?: string;
  name_fr: string;
  name_ar: string | null;
}

export interface TenderSummary {
  id: string;
  reference: string | null;
  title: string;
  tender_kind: 'ao' | 'bdc' | 'donor' | 'concession';
  procedure_type: string | null;
  buyer_name: string | null;
  location_raw: string | null;
  published_at: string | null;
  deadline_at: string | null;
  estimation_mad: string | number | null;
  caution_mad: string | number | null;
  currency: string;
  status: string;
  source_url: string;
  lots_count: number;
  primary_source_code: string;
  primary_source_name: string;
  overlap_mode: string;
  region_code: string | null;
  region_name_fr: string | null;
  region_name_ar: string | null;
  province_code: string | null;
  province_name_fr: string | null;
  province_name_ar: string | null;
  linked_sources?: LinkedSource[];
  sectors?: SectorTag[];
}

export interface TenderDetailResponse {
  tender: TenderSummary;
  linked_sources: LinkedSource[];
  versions: Array<{
    version_no: number;
    change_type: string;
    diff_json: Record<string, { old: unknown; new: unknown }>;
    detected_at: string;
  }>;
  documents: Array<{
    id: number;
    doc_type: string;
    title: string;
    source_url: string;
    mime_type: string | null;
    size_bytes: number | null;
  }>;
  offers: Array<{
    lot_no: string;
    bidder_name: string;
    offre_apres_mad: number | null;
    is_winner: boolean;
    rang: number | null;
    award_date: string | null;
  }>;
  sectors: SectorTag[];
  benchmark: {
    sample_count: number;
    p25: number | null;
    p50: number | null;
    p75: number | null;
  } | null;
}

export interface FacetSource {
  code: string;
  name: string;
  tier: string;
  overlap_mode: string;
  base_url: string;
  last_synced_at: string | null;
  tender_count: number;
}

export interface FacetRegion {
  id: number;
  code: string;
  name_fr: string;
  name_ar: string;
  tender_count: number;
}

export interface FacetProvince {
  id: number;
  region_id: number;
  region_code: string;
  code: string;
  name_fr: string;
  name_ar: string;
}

export interface FacetSector {
  id: number;
  parent_id: number | null;
  parent_code: string | null;
  code: string;
  kind: string;
  name_fr: string;
  name_ar: string | null;
  tender_count: number;
}

export interface FacetsResponse {
  sources: FacetSource[];
  regions: FacetRegion[];
  provinces: FacetProvince[];
  sectors: FacetSector[];
}

export interface UserProfile {
  user_id: string;
  company_name: string | null;
  phone?: string | null;
  preferred_lang: Lang;
  sector_ids: number[];
  region_ids: number[];
  province_ids: number[];
  source_codes: string[];
  tender_kinds: string[];
  min_budget_mad: number | null;
  max_budget_mad: number | null;
  ai_preferences?: AiPreferences;
  consent_law_0908: boolean;
}

export interface AiPreferences {
  include_kinds: Array<'ao' | 'bdc'>;
  horizon_days: number;
  min_days_left: number;
  min_budget_mad: number | null;
  max_budget_mad: number | null;
  priority_mode: 'balanced' | 'urgency' | 'budget' | 'exclusive';
  include_keywords: string[];
  exclude_keywords: string[];
  preferred_source_codes: string[];
  custom_instructions: string;
}

export interface NormalScanItem extends TenderSummary {
  priority_score: number;
  priority_tier: 'Haute' | 'Moyenne' | 'Veille';
  days_left: number | null;
  match_reasons: string[];
  docs_count?: number;
}

export interface NormalScanResponse {
  summary: string;
  horizon_days: number;
  total_scanned: number;
  matched_count: number;
  ao_count: number;
  bdc_count: number;
  preferences: AiPreferences;
  items: NormalScanItem[];
}
