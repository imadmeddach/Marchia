import {
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FolderOpen,
  Layers,
  Loader2,
  Clock,
  Wallet,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  createAlertRule,
  daysCountdown,
  downloadTenderDocument,
  fetchTenderDetail,
  fetchTenders,
  formatMad,
  formatShortDate,
  saveTenderItem,
} from '../api';
import { DecreeCalculator } from './DecreeCalculator';
import { COPY } from '../i18n';
import type {
  FacetsResponse,
  TenderDetailResponse,
  TenderDocument,
  TenderSummary,
  UserProfile,
} from '../types';

function pickDceMeta(tender: TenderSummary): {
  qualification: string | null;
  visite: string | null;
  delai: string | null;
  lotsSummary: string | null;
} {
  const extra = tender.extra_json;
  const str = (v: unknown): string | null =>
    typeof v === 'string' && v.trim() ? v.trim() : null;
  return {
    qualification: str(tender.qualification) ?? str(extra?.qualification),
    visite: str(tender.visite_lieux) ?? str(extra?.visite_lieux),
    delai: str(tender.delai_execution) ?? str(extra?.delai_execution),
    lotsSummary: str(tender.lots_summary) ?? str(extra?.lots_summary),
  };
}

interface TendersWorkspaceProps {
  kind: 'ao' | 'bdc';
  facets: FacetsResponse;
  profile: UserProfile | null;
  initialQuery?: string;
  initialSector?: string;
  initialSources?: string[];
  initialTenderId?: string | null;
  seedVersion?: number;
}

export function TendersWorkspace({
  kind,
  facets,
  profile,
  initialQuery = '',
  initialSector = '',
  initialSources = [],
  initialTenderId = null,
  seedVersion = 0,
}: TendersWorkspaceProps) {
  const t = COPY.fr;

  const [searchText, setSearchText] = useState(initialQuery);
  const [debouncedQ, setDebouncedQ] = useState(initialQuery);
  const [selectedSources, setSelectedSources] = useState<string[]>(initialSources);
  const [selectedSectors, setSelectedSectors] = useState<string[]>(initialSector ? [initialSector] : []);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [hideCancelled, setHideCancelled] = useState(true);
  const [forMeActive, setForMeActive] = useState(false);
  const [sort, setSort] = useState<'deadline_asc' | 'recent' | 'budget_desc'>('deadline_asc');
  const [page, setPage] = useState(1);

  const [openPopover, setOpenPopover] = useState<'source' | 'sector' | 'region' | null>(null);
  const [sectorQuery, setSectorQuery] = useState('');

  const [items, setItems] = useState<TenderSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [kpi, setKpi] = useState({ open_count: 0, exclusive_count: 0, closing_week: 0, total_estimation_mad: 0 });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(initialTenderId ?? null);
  const [pinnedTenderId, setPinnedTenderId] = useState<string | null>(initialTenderId ?? null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(Boolean(initialTenderId));
  const [detail, setDetail] = useState<TenderDetailResponse | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [downloadingDocId, setDownloadingDocId] = useState<number | null>(null);

  async function handleDownloadDocument(tenderId: string, doc: TenderDocument) {
    setDownloadingDocId(doc.id);
    setActionToast(null);
    try {
      await downloadTenderDocument(tenderId, doc.id, doc.title || doc.doc_type);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Échec du téléchargement';
      if (msg === 'AUTH_REQUIRED') {
        setActionToast('Connectez-vous pour télécharger ce document.');
      } else if (doc.source_url && /^https?:\/\//i.test(doc.source_url)) {
        window.open(doc.source_url, '_blank', 'noopener,noreferrer');
      } else {
        setActionToast(msg);
      }
    } finally {
      setDownloadingDocId(null);
    }
  }

  useEffect(() => {
    setSearchText(initialQuery);
    setDebouncedQ(initialQuery);
    setSelectedSources(initialSources);
    setSelectedSectors(initialSector ? [initialSector] : []);
    setSelectedRegions([]);
    setForMeActive(false);
    setPage(1);
    if (initialTenderId) {
      setPinnedTenderId(initialTenderId);
      setSelectedId(initialTenderId);
      setMobileDetailOpen(true);
    } else {
      setPinnedTenderId(null);
      setMobileDetailOpen(false);
    }
  }, [seedVersion, kind, initialTenderId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchText);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchText]);

  useEffect(() => {
    if (forMeActive && profile) {
      const secCodes = facets.sectors
        .filter((s) => profile.sector_ids.includes(s.id))
        .map((s) => s.code);
      const regCodes = facets.regions
        .filter((r) => profile.region_ids.includes(r.id))
        .map((r) => r.code);
      setSelectedSectors(secCodes);
      setSelectedRegions(regCodes);
      setSelectedSources(profile.source_codes || []);
      setPage(1);
    }
  }, [forMeActive, profile, facets]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFetchError(null);
    fetchTenders({
      q: debouncedQ,
      kind,
      sources: selectedSources.join(','),
      sectors: selectedSectors.join(','),
      regions: selectedRegions.join(','),
      hideCancelled: String(hideCancelled),
      sort,
      page,
      pageSize: 20,
    })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setTotal(res.total);
        setKpi({
          open_count: res.kpi?.open_count ?? 0,
          exclusive_count: res.kpi?.exclusive_count ?? 0,
          closing_week: res.kpi?.closing_week ?? 0,
          total_estimation_mad: Number(res.kpi?.total_estimation_mad ?? 0),
        });
        if (
          res.items.length > 0 &&
          (!selectedId || (!pinnedTenderId && !res.items.some((i) => i.id === selectedId)))
        ) {
          setSelectedId(res.items[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : 'Erreur de chargement des marchés.';
        setFetchError(
          msg === 'AUTH_REQUIRED'
            ? 'Connectez-vous depuis Compte & Profil pour consulter les marchés.'
            : msg
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debouncedQ, kind, selectedSources, selectedSectors, selectedRegions, hideCancelled, sort, page]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    let active = true;
    setDetail(null);
    fetchTenderDetail(selectedId)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch(() => {
        if (active) setDetail(null);
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  function toggleCsv(list: string[], code: string, setter: (v: string[]) => void) {
    setForMeActive(false);
    setPage(1);
    setter(list.includes(code) ? list.filter((c) => c !== code) : [...list, code]);
  }

  async function handleFollow(id: string) {
    try {
      await saveTenderItem(id);
      setActionToast('Ajouté à « Mes suivis »');
    } catch (e) {
      setActionToast(e instanceof Error ? e.message : 'Erreur');
    }
    setTimeout(() => setActionToast(null), 2500);
  }

  async function handleAlertFromTender(tender: TenderSummary) {
    try {
      await createAlertRule({
        name: `Alerte · ${tender.reference || tender.primary_source_name}`.slice(0, 120),
        query_text: tender.reference || undefined,
        tender_kinds: [tender.tender_kind],
        source_codes: [tender.primary_source_code],
      });
      setActionToast('Alerte créée');
    } catch (e) {
      setActionToast(e instanceof Error ? e.message : 'Erreur');
    }
    setTimeout(() => setActionToast(null), 2500);
  }

  const activeTender = detail?.tender || items.find((i) => i.id === selectedId) || null;
  const p25 = detail?.benchmark?.p25 ? Number(detail.benchmark.p25) : null;
  const p75 = detail?.benchmark?.p75 ? Number(detail.benchmark.p75) : null;

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 md:pb-9 flex flex-col gap-6 max-w-[1440px] w-full mx-auto min-w-0 overflow-x-hidden">
      {/* Seamless Workspace Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0">
        <div>
          <h1 className="text-[22px] font-semibold text-[#F4F4F2] tracking-tight">
            {kind === 'bdc' ? t.navBdc : t.navAo}
          </h1>
          <p className="hidden sm:block text-[13px] text-[#8F9490]">
            {kind === 'bdc' ? t.subtitleBdc : t.subtitleAo}
          </p>
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex-1 md:w-[320px] flex items-center">
            <Search className="w-4 h-4 text-[#8F9490] absolute start-3 pointer-events-none" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-lg bg-white/[0.04] border border-white/[0.09] ps-9 pe-3 py-2 text-[13px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:bg-white/[0.06] focus:border-[#FACC15]/70 focus:outline-none"
            />
          </div>
        </div>
      </header>

      {/* Spacious 4-Card KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
        <article className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-4 lg:p-5 flex flex-col justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 text-[#8F9490] text-[13px]">
            <FolderOpen className="w-4 h-4 shrink-0 text-[#FACC15]" />
            <span className="truncate">{t.kpiOpen}</span>
          </div>
          <span className="text-[22px] sm:text-[24px] font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
            {kpi.open_count.toLocaleString('fr-FR')}
          </span>
        </article>

        <article className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-4 lg:p-5 flex flex-col justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 text-[#8F9490] text-[13px]">
            <Layers className="w-4 h-4 shrink-0 text-[#FACC15]" />
            <span className="truncate">{t.kpiExclusive}</span>
          </div>
          <span className="text-[22px] sm:text-[24px] font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
            {kpi.exclusive_count.toLocaleString('fr-FR')}
          </span>
        </article>

        <article className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-4 lg:p-5 flex flex-col justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 text-[#8F9490] text-[13px]">
            <Clock className="w-4 h-4 shrink-0 text-[#FACC15]" />
            <span className="truncate">{t.kpiClosing}</span>
          </div>
          <span className="text-[22px] sm:text-[24px] font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
            {kpi.closing_week.toLocaleString('fr-FR')}
          </span>
        </article>

        <article className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-4 lg:p-5 flex flex-col justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 text-[#8F9490] text-[13px]">
            <Wallet className="w-4 h-4 shrink-0 text-[#FACC15]" />
            <span className="truncate">{t.kpiVolume}</span>
          </div>
          <span className="text-[20px] sm:text-[22px] lg:text-[24px] font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
            {kpi.total_estimation_mad > 0
              ? `${(kpi.total_estimation_mad / 1_000_000).toFixed(1)} M DH`
              : '—'}
          </span>
        </article>
      </section>

      {/* Smooth Progressive Filter Chips + Searchable Popovers */}
      <section className="relative flex flex-col gap-3 min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
          <div className="flex items-center lg:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0 max-w-full">
            {profile && (
              <button
                type="button"
                onClick={() => {
                  if (forMeActive) {
                    setForMeActive(false);
                    setSelectedSectors([]);
                    setSelectedRegions([]);
                    setSelectedSources([]);
                    setPage(1);
                  } else {
                    setForMeActive(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                  forMeActive
                    ? 'bg-[#1B3028] border-[#FACC15]/60 text-[#F4F4F2]'
                    : 'bg-white/[0.04] border-white/[0.09] text-[#8F9490] hover:text-[#F4F4F2]'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${forMeActive ? 'bg-[#FACC15]' : 'bg-[#8F9490]'}`} />
                <span>{t.forMe}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setOpenPopover(openPopover === 'source' ? null : 'source')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                selectedSources.length > 0
                  ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                  : 'bg-white/[0.04] border-white/[0.09] text-[#F4F4F2] hover:bg-white/[0.07]'
              }`}
            >
              <span>
                {selectedSources.length === 0 ? 'Source: Toutes' : `Sources (${selectedSources.length})`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#8F9490]" />
            </button>

            <button
              type="button"
              onClick={() => setOpenPopover(openPopover === 'sector' ? null : 'sector')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                selectedSectors.length > 0
                  ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                  : 'bg-white/[0.04] border-white/[0.09] text-[#F4F4F2] hover:bg-white/[0.07]'
              }`}
            >
              <span>
                {selectedSectors.length === 0 ? "Secteur d'activité" : `Secteurs (${selectedSectors.length})`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#8F9490]" />
            </button>

            <button
              type="button"
              onClick={() => setOpenPopover(openPopover === 'region' ? null : 'region')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                selectedRegions.length > 0
                  ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                  : 'bg-white/[0.04] border-white/[0.09] text-[#F4F4F2] hover:bg-white/[0.07]'
              }`}
            >
              <span>
                {selectedRegions.length === 0 ? 'Région: 12 régions' : `Régions (${selectedRegions.length})`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#8F9490]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setHideCancelled((v) => !v);
                setPage(1);
              }}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                hideCancelled
                  ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                  : 'bg-white/[0.04] border-white/[0.09] text-[#8F9490]'
              }`}
            >
              <Check className={`w-3.5 h-3.5 ${hideCancelled ? 'text-[#FACC15]' : 'text-[#8F9490]'}`} />
              <span>{t.hideCancelled}</span>
            </button>

            {(selectedSources.length > 0 || selectedSectors.length > 0 || selectedRegions.length > 0) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSources([]);
                  setSelectedSectors([]);
                  setSelectedRegions([]);
                  setForMeActive(false);
                  setPage(1);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] border border-white/[0.09] px-3 py-1.5 text-[12px] font-medium text-[#8F9490] hover:text-[#F4F4F2] whitespace-nowrap shrink-0 transition-colors"
              >
                <X className="w-3 h-3" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
            <span className="text-[13px] text-[#8F9490] tabular-nums" dir="ltr">
              {total.toLocaleString('fr-FR')} marchés
            </span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as typeof sort);
                setPage(1);
              }}
              className="rounded-full bg-[#141615] border border-white/[0.12] px-3.5 py-1.5 text-[13px] font-medium text-[#F4F4F2] focus:border-[#FACC15]/70 focus:outline-none"
            >
              <option value="deadline_asc" className="bg-[#141615] text-[#F4F4F2]">Clôture proche</option>
              <option value="recent" className="bg-[#141615] text-[#F4F4F2]">Récemment mis à jour</option>
              <option value="budget_desc" className="bg-[#141615] text-[#F4F4F2]">Montant décroissant</option>
            </select>
          </div>
        </div>

        {/* Searchable Popovers */}
        {openPopover === 'source' && (
          <div className="rounded-xl bg-[#141615] border border-white/[0.12] p-4 shadow-2xl flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#F4F4F2]">Filtrer par portail (1, plusieurs ou tous)</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSources([]);
                    setForMeActive(false);
                    setPage(1);
                  }}
                  className="rounded-full bg-white/[0.06] border border-white/[0.09] px-3 py-1 text-[12px] font-medium text-[#F4F4F2] hover:bg-white/[0.10]"
                >
                  Toutes les sources
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSources(
                      facets.sources.filter((s) => s.overlap_mode === 'exclusive').map((s) => s.code)
                    );
                    setForMeActive(false);
                    setPage(1);
                  }}
                  className="rounded-full bg-[#1B3028] border border-[#2E5244] text-[#FACC15] px-3 py-1 text-[12px] font-medium hover:bg-[#234035]"
                >
                  EEPs Exclusifs hors PMMP
                </button>
                <button
                  type="button"
                  onClick={() => setOpenPopover(null)}
                  className="text-[12px] text-[#FACC15] hover:underline font-medium px-2"
                >
                  Fermer
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {facets.sources.map((s) => {
                const checked = selectedSources.includes(s.code);
                return (
                  <label
                    key={s.code}
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 cursor-pointer text-[13px] transition-colors ${
                      checked
                        ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                        : 'bg-white/[0.03] border-white/[0.08] text-[#F4F4F2] hover:border-white/[0.16]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCsv(selectedSources, s.code, setSelectedSources)}
                        className="accent-[#FACC15]"
                      />
                      <span className="truncate">{s.name}</span>
                    </span>
                    <span className="text-[12px] text-[#8F9490] tabular-nums">{s.tender_count}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {openPopover === 'sector' && (
          <div className="rounded-xl bg-[#141615] border border-white/[0.12] p-4 shadow-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <input
                type="search"
                value={sectorQuery}
                onChange={(e) => setSectorQuery(e.target.value)}
                placeholder="Rechercher un secteur, domaine ou nature BDC..."
                className="flex-1 max-w-md rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[13px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:border-[#FACC15]/70 focus:outline-none"
              />
              <button type="button" onClick={() => setOpenPopover(null)} className="text-[12px] text-[#FACC15] hover:underline font-medium">
                Fermer
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto">
              {facets.sectors
                .filter((s) =>
                  `${s.name_fr} ${s.name_ar || ''}`.toLowerCase().includes(sectorQuery.toLowerCase())
                )
                .map((s) => {
                  const checked = selectedSectors.includes(s.code);
                  return (
                    <label
                      key={s.code}
                      className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 cursor-pointer text-[13px] transition-colors ${
                        checked
                          ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                          : 'bg-white/[0.03] border-white/[0.08] text-[#F4F4F2] hover:border-white/[0.16]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCsv(selectedSectors, s.code, setSelectedSectors)}
                          className="accent-[#FACC15]"
                        />
                        <span className={`${!s.parent_id ? 'font-medium text-[#F4F4F2]' : 'ps-2 text-[#8F9490]'} truncate`}>
                          {s.name_fr}
                        </span>
                      </span>
                      <span className="text-[12px] text-[#8F9490] tabular-nums">{s.tender_count}</span>
                    </label>
                  );
                })}
            </div>
          </div>
        )}

        {openPopover === 'region' && (
          <div className="rounded-xl bg-[#141615] border border-white/[0.12] p-4 shadow-2xl flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#F4F4F2]">12 Régions du Maroc</span>
              <button type="button" onClick={() => setOpenPopover(null)} className="text-[12px] text-[#FACC15] hover:underline font-medium">
                Fermer
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {facets.regions.map((r) => {
                const checked = selectedRegions.includes(r.code);
                return (
                  <label
                    key={r.code}
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 cursor-pointer text-[13px] transition-colors ${
                      checked
                        ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                        : 'bg-white/[0.03] border-white/[0.08] text-[#F4F4F2] hover:border-white/[0.16]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCsv(selectedRegions, r.code, setSelectedRegions)}
                        className="accent-[#FACC15]"
                      />
                      <span className="truncate">{r.name_fr}</span>
                    </span>
                    <span className="text-[12px] text-[#8F9490] tabular-nums">{r.tender_count}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Spacious 54/46 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[54fr_46fr] gap-7 items-start min-w-0">
        {/* Feed */}
        <section className="flex flex-col gap-4 min-w-0">
          {loading ? (
            <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center text-[14px] text-[#8F9490]">
              Chargement des marchés...
            </div>
          ) : fetchError ? (
            <div className="rounded-[14px] bg-red-500/10 border border-red-500/25 p-8 text-center text-[14px] text-red-200">
              {fetchError}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center text-[14px] text-[#8F9490]">
              Aucun marché trouvé avec ces filtres.
            </div>
          ) : (
            items.map((item) => {
              const selected = item.id === selectedId;
              const countdown = daysCountdown(item.deadline_at);
              const linkedCount = item.linked_sources?.length ?? 1;
              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setPinnedTenderId(null);
                    setSelectedId(item.id);
                    setMobileDetailOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setPinnedTenderId(null);
                      setSelectedId(item.id);
                      setMobileDetailOpen(true);
                    }
                  }}
                  className={`rounded-[14px] p-4 lg:p-5 flex flex-col gap-3 cursor-pointer transition-colors min-w-0 ${
                    selected
                      ? 'bg-[#1B3028]/35 border-[1.5px] border-[#FACC15]/80'
                      : 'bg-white/[0.04] border border-white/[0.09] hover:border-white/[0.18] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.reference && (
                        <span className="rounded-md bg-white/[0.06] border border-white/[0.09] px-2 py-0.5 text-[12px] font-medium text-[#F4F4F2] tabular-nums" dir="ltr">
                          {item.reference}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                          item.overlap_mode === 'exclusive'
                            ? 'bg-[#1B3028] border border-[#2E5244] text-[#FACC15]'
                            : 'bg-white/[0.06] border border-white/[0.08] text-[#8F9490]'
                        }`}
                      >
                        {item.primary_source_name}
                        {linkedCount > 1 ? ` · Multi (${linkedCount})` : ''}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                          item.status === 'cancelled'
                            ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                            : item.status === 'modified'
                            ? 'bg-[#FACC15]/15 text-[#FACC15] border border-[#FACC15]/30'
                            : 'bg-[#1B3028] text-[#6EE7B7] border border-[#2E5244]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.status === 'cancelled'
                              ? 'bg-red-400'
                              : item.status === 'modified'
                              ? 'bg-[#FACC15]'
                              : 'bg-[#34D399]'
                          }`}
                        />
                        <span>
                          {item.status === 'cancelled'
                            ? 'Annulé'
                            : item.status === 'modified'
                            ? 'Rectificatif'
                            : 'En cours'}
                        </span>
                      </span>
                    </div>
                    <span className="text-[12px] text-[#8F9490] tabular-nums" dir="ltr">
                      {countdown ? <span className="text-[#FACC15] font-medium">{countdown} · </span> : ''}
                      {formatShortDate(item.deadline_at)}
                    </span>
                  </div>

                  <h2 className="text-[15px] font-semibold leading-snug text-[#F4F4F2] line-clamp-2" dir="auto">
                    {item.title}
                  </h2>

                  {(() => {
                    const meta = pickDceMeta(item);
                    if (!meta.qualification && !meta.visite && !meta.delai) return null;
                    return (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {meta.qualification && (
                          <span
                            title={meta.qualification}
                            className="inline-flex items-center rounded-md bg-white/[0.04] border border-white/[0.09] px-2 py-0.5 text-[12px] text-[#8F9490] max-w-[230px] truncate"
                          >
                            Qualification : {meta.qualification}
                          </span>
                        )}
                        {meta.visite && (
                          <span
                            title={meta.visite}
                            className="inline-flex items-center rounded-md bg-white/[0.04] border border-white/[0.09] px-2 py-0.5 text-[12px] text-[#8F9490] max-w-[220px] truncate"
                          >
                            Visite des lieux : {meta.visite}
                          </span>
                        )}
                        {meta.delai && (
                          <span
                            title={meta.delai}
                            className="inline-flex items-center rounded-md bg-[#1B3028]/40 border border-[#2E5244] px-2 py-0.5 text-[12px] text-[#FACC15] max-w-[180px] truncate"
                          >
                            Délai : {meta.delai}
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="text-[13px] text-[#8F9490]" dir="auto">
                      {item.buyer_name || item.primary_source_name}
                      {item.region_name_fr ? ` · ${item.region_name_fr}` : ''}
                    </span>
                    <div className="flex items-center gap-2 shrink-0 text-[13px] tabular-nums" dir="ltr">
                      {item.estimation_mad ? (
                        <span className="font-semibold text-[#F4F4F2]">{formatMad(item.estimation_mad, item.currency)}</span>
                      ) : item.caution_mad ? (
                        <span className="font-semibold text-[#F4F4F2]">Caution {formatMad(item.caution_mad, item.currency)}</span>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {total > 20 && (
            <div className="flex items-center justify-between pt-2" dir="ltr">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg bg-white/[0.04] border border-white/[0.09] px-3.5 py-1.5 text-[13px] text-[#F4F4F2] hover:bg-white/[0.08] disabled:opacity-40"
              >
                Précédent
              </button>
              <span className="text-[13px] text-[#8F9490] tabular-nums">
                Page {page} / {Math.ceil(total / 20)}
              </span>
              <button
                type="button"
                disabled={page * 20 >= total}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg bg-white/[0.04] border border-white/[0.09] px-3.5 py-1.5 text-[13px] text-[#F4F4F2] hover:bg-white/[0.08] disabled:opacity-40"
              >
                Suivant
              </button>
            </div>
          )}
        </section>

        {/* Right Docked Detail Pane (spacious & comfortable) */}
        <aside
          className={`${
            mobileDetailOpen
              ? 'fixed inset-0 z-40 overflow-y-auto bg-[#0D0E0D] p-4 sm:p-5 pb-24 lg:static lg:inset-auto lg:z-auto lg:overflow-visible lg:bg-white/[0.04] lg:p-7'
              : 'hidden lg:flex lg:p-7 lg:bg-white/[0.04]'
          } rounded-none lg:rounded-2xl border-0 lg:border lg:border-white/[0.09] flex-col gap-6 min-w-0`}
        >
          {mobileDetailOpen && (
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="lg:hidden self-start inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] border border-white/[0.10] px-3 py-1.5 text-[13px] font-medium text-[#F4F4F2]"
            >
              <X className="w-4 h-4" />
              <span>Retour aux résultats</span>
            </button>
          )}
          {!activeTender ? (
            <p className="text-[14px] text-[#8F9490]">Sélectionnez un marché pour afficher ses détails.</p>
          ) : (
            <>
              <header className="flex flex-col gap-3 pb-5 border-b border-white/[0.09]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#1B3028] border border-[#2E5244] text-[#FACC15] px-3 py-1 text-[12px] font-medium">
                    {activeTender.primary_source_name}
                  </span>
                  <span className="text-[12.5px] font-medium text-[#8F9490] tabular-nums" dir="ltr">
                    {activeTender.reference || activeTender.tender_kind.toUpperCase()}
                  </span>
                </div>
                <h2 className="text-[18px] font-semibold leading-snug text-[#F4F4F2]" dir="auto">
                  {activeTender.title}
                </h2>
                <p className="text-[13.5px] text-[#8F9490]" dir="auto">
                  {activeTender.buyer_name || activeTender.primary_source_name}
                  {activeTender.location_raw ? ` · ${activeTender.location_raw}` : ''}
                </p>
              </header>

              {/* Calm 2x2 Key-Value Metrics Surface */}
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 sm:p-5 grid grid-cols-2 gap-x-4 sm:gap-x-6 gap-y-4">
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] text-[#8F9490]">{t.caution}</span>
                  <span className="text-[14px] sm:text-[14.5px] font-semibold text-[#F4F4F2] tabular-nums break-words" dir="ltr">
                    {activeTender.caution_mad ? (
                      formatMad(activeTender.caution_mad, activeTender.currency)
                    ) : (
                      <span className="font-normal text-[#8F9490]">Non publiée</span>
                    )}
                  </span>
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] text-[#8F9490]">{t.deadline}</span>
                  <span className="text-[14px] sm:text-[14.5px] font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
                    {formatShortDate(activeTender.deadline_at)}
                  </span>
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] text-[#8F9490]">{t.estimation}</span>
                  <span className="text-[14px] sm:text-[14.5px] font-semibold text-[#FACC15] tabular-nums break-words" dir="ltr">
                    {activeTender.estimation_mad ? (
                      formatMad(activeTender.estimation_mad, activeTender.currency)
                    ) : (
                      <span className="font-normal text-[#8F9490]">Non publiée</span>
                    )}
                  </span>
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <span className="text-[12px] text-[#8F9490]">{t.modality}</span>
                  <span className="text-[14px] sm:text-[14.5px] font-semibold text-[#F4F4F2] uppercase">
                    {activeTender.procedure_type || 'AOO'}
                  </span>
                </div>
              </div>

              {(() => {
                const meta = pickDceMeta(activeTender);
                if (!meta.qualification && !meta.visite && !meta.delai && !meta.lotsSummary) {
                  return null;
                }
                return (
                  <div className="flex flex-wrap gap-2">
                    {meta.qualification && (
                      <span className="inline-flex items-center rounded-lg bg-white/[0.04] border border-white/[0.09] px-2.5 py-1 text-[12px] text-[#F4F4F2]">
                        <span className="text-[#8F9490] mr-1">Qualification :</span>
                        <span className="font-medium">{meta.qualification}</span>
                      </span>
                    )}
                    {meta.visite && (
                      <span className="inline-flex items-center rounded-lg bg-white/[0.04] border border-white/[0.09] px-2.5 py-1 text-[12px] text-[#F4F4F2]">
                        <span className="text-[#8F9490] mr-1">Visite des lieux :</span>
                        <span className="font-medium">{meta.visite}</span>
                      </span>
                    )}
                    {meta.delai && (
                      <span className="inline-flex items-center rounded-lg bg-[#1B3028] border border-[#2E5244] px-2.5 py-1 text-[12px] text-[#FACC15] font-medium">
                        Délai : {meta.delai}
                      </span>
                    )}
                    {meta.lotsSummary && (
                      <span className="inline-flex items-center rounded-lg bg-white/[0.04] border border-white/[0.09] px-2.5 py-1 text-[12px] text-[#F4F4F2]">
                        <span className="text-[#8F9490] mr-1">Lots :</span>
                        <span className="font-medium">{meta.lotsSummary}</span>
                      </span>
                    )}
                  </div>
                );
              })()}

              {p25 !== null && p75 !== null && p25 > 0 && p75 > 0 && (
                <section className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-[#F4F4F2]">
                      {t.benchmarkTitle}
                      {detail?.benchmark?.sample_count ? (
                        <span className="text-[12px] text-[#8F9490] font-normal ms-1.5">
                          ({detail.benchmark.sample_count} marchés)
                        </span>
                      ) : null}
                    </span>
                    <span className="text-[13px] font-semibold text-[#FACC15] tabular-nums" dir="ltr">
                      {formatMad(p25)} – {formatMad(p75)}
                    </span>
                  </div>
                  <div className="relative h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                    <div className="absolute top-0 bottom-0 left-1/4 w-1/2 rounded-full bg-[#1B3028] border border-[#FACC15]/50" />
                    <div className="absolute top-0 bottom-0 left-1/2 w-1 rounded-full bg-[#FACC15]" />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[12px] text-[#8F9490] tabular-nums" dir="ltr">
                    <span>P25 : {formatMad(p25)}</span>
                    <span>P75 : {formatMad(p75)}</span>
                  </div>
                </section>
              )}

              <div className="flex flex-col gap-3">
                <a
                  href={activeTender.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#FACC15] text-[#0D0E0D] px-4 py-2.5 text-[14px] font-semibold hover:bg-[#FDE047] transition-colors"
                >
                  <span>{t.downloadDce}</span>
                  <ExternalLink className="w-4 h-4 opacity-90" />
                </a>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleFollow(activeTender.id)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.04] border border-white/[0.09] px-3 py-2 text-[13px] font-medium text-[#F4F4F2] hover:bg-white/[0.08] transition-colors"
                  >
                    <Bookmark className="w-4 h-4 text-[#FACC15]" />
                    <span>{t.follow}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAlertFromTender(activeTender)}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/[0.04] border border-white/[0.09] px-3 py-2 text-[13px] font-medium text-[#F4F4F2] hover:bg-white/[0.08] transition-colors"
                  >
                    <Bell className="w-4 h-4 text-[#FACC15]" />
                    <span>{t.createAlert}</span>
                  </button>
                </div>

                {actionToast && <p className="text-[12.5px] text-[#FACC15] font-medium">{actionToast}</p>}
              </div>

              {activeTender.tender_kind === 'ao' && (
                <DecreeCalculator
                  key={activeTender.id}
                  estimationMad={activeTender.estimation_mad}
                  currency={activeTender.currency}
                />
              )}

              {detail?.documents && detail.documents.length > 0 && (
                <section className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 flex flex-col gap-2.5">
                  <span className="text-[12.5px] font-semibold text-[#F4F4F2]">
                    Pièces &amp; Dossiers ({detail.documents.length})
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {detail.documents.map((doc) => {
                      const isDownloading = downloadingDocId === doc.id;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          disabled={isDownloading}
                          onClick={() => handleDownloadDocument(activeTender.id, doc)}
                          className="w-full text-left flex items-center justify-between gap-2 rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-2 text-[12.5px] text-[#F4F4F2] hover:border-[#FACC15]/50 hover:text-[#FACC15] transition-colors disabled:opacity-60"
                        >
                          <span className="truncate">{doc.title || doc.doc_type.toUpperCase()}</span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {isDownloading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FACC15]" />
                            ) : (
                              <Download className="w-3.5 h-3.5 text-[#8F9490]" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {detail?.offers && detail.offers.length > 0 && (
                <section className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 flex flex-col gap-2.5">
                  <span className="text-[12.5px] font-semibold text-[#F4F4F2]">
                    Résultats &amp; Offres ({detail.offers.length})
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {detail.offers.slice(0, 6).map((offer, idx) => (
                      <div
                        key={`${offer.lot_no}-${offer.bidder_name}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/[0.03] border border-white/[0.06] px-3 py-2 text-[12.5px]"
                      >
                        <span className="min-w-0 truncate text-[#F4F4F2]" dir="auto">
                          {offer.is_winner ? (
                            <span className="text-[#6EE7B7] font-semibold me-1.5">Attributaire ·</span>
                          ) : offer.rang ? (
                            <span className="text-[#8F9490] me-1.5">#{offer.rang}</span>
                          ) : null}
                          {offer.bidder_name}
                        </span>
                        <span className="font-semibold text-[#FACC15] tabular-nums shrink-0" dir="ltr">
                          {formatMad(offer.offre_apres_mad, activeTender.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {detail?.linked_sources && detail.linked_sources.length > 1 && (
                <section className="flex flex-col gap-2 pt-2 border-t border-white/[0.09]">
                  <span className="text-[12px] font-medium text-[#8F9490]">
                    Également publié sur
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {detail.linked_sources.map((ls) => (
                      <a
                        key={ls.code}
                        href={ls.url || activeTender.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/[0.09] px-3 py-1 text-[12px] font-medium text-[#F4F4F2] hover:border-[#FACC15]/50 hover:text-[#FACC15] transition-colors"
                      >
                        <span>{ls.name}</span>
                        <ExternalLink className="w-3 h-3 opacity-70" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {detail?.versions && detail.versions.some((v) => v.version_no > 1 || v.change_type !== 'initial') && (
                <section className="rounded-xl bg-[#FACC15]/10 border border-[#FACC15]/30 p-4 flex flex-col gap-1.5">
                  <span className="text-[12.5px] font-semibold text-[#FACC15]">
                    Rectificatifs détectés ({detail.versions.length - 1})
                  </span>
                  {detail.versions
                    .filter((v) => v.version_no > 1 || v.change_type !== 'initial')
                    .slice(0, 3)
                    .map((v) => (
                      <span key={v.version_no} className="text-[12px] text-[#F4F4F2] tabular-nums">
                        v{v.version_no} · {v.change_type} · {formatShortDate(v.detected_at)}
                      </span>
                    ))}
                </section>
              )}

              <footer className="pt-4 border-t border-white/[0.09]">
                <p className="text-[12px] text-[#8F9490] leading-relaxed">{t.disclaimer}</p>
              </footer>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
