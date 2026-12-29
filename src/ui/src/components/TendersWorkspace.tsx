import {
  Bell,
  Bookmark,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FolderOpen,
  Layers,
  Clock,
  Wallet,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  createAlertRule,
  daysCountdown,
  fetchTenderDetail,
  fetchTenders,
  formatMad,
  formatShortDate,
  saveTenderItem,
} from '../api';
import { COPY } from '../i18n';
import type {
  FacetsResponse,
  Lang,
  TenderDetailResponse,
  TenderSummary,
  UserProfile,
} from '../types';

interface TendersWorkspaceProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  kind: 'ao' | 'bdc';
  facets: FacetsResponse;
  profile: UserProfile | null;
  initialQuery?: string;
  initialSector?: string;
  initialSources?: string[];
  seedVersion?: number;
}

export function TendersWorkspace({
  lang,
  onToggleLang,
  kind,
  facets,
  profile,
  initialQuery = '',
  initialSector = '',
  initialSources = [],
  seedVersion = 0,
}: TendersWorkspaceProps) {
  const t = COPY[lang];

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

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [detail, setDetail] = useState<TenderDetailResponse | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  useEffect(() => {
    setSearchText(initialQuery);
    setDebouncedQ(initialQuery);
    setSelectedSources(initialSources);
    setSelectedSectors(initialSector ? [initialSector] : []);
    setSelectedRegions([]);
    setForMeActive(false);
    setPage(1);
    setMobileDetailOpen(false);
  }, [seedVersion, kind]);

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
        if (res.items.length > 0 && (!selectedId || !res.items.some((i) => i.id === selectedId))) {
          setSelectedId(res.items[0].id);
        }
      })
      .catch(() => {})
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
    fetchTenderDetail(selectedId)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch(() => {});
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
      setActionToast(lang === 'ar' ? 'تمت الإضافة للمتابعة' : 'Ajouté à « Mes suivis »');
    } catch (e) {
      setActionToast(e instanceof Error ? e.message : 'Erreur');
    }
    setTimeout(() => setActionToast(null), 2500);
  }

  async function handleAlertFromTender(tender: TenderSummary) {
    try {
      await createAlertRule({
        name: `Alerte · ${tender.reference || tender.primary_source_name}`,
        query_text: tender.reference || undefined,
        source_codes: [tender.primary_source_code],
      });
      setActionToast(lang === 'ar' ? 'تم إنشاء التنبيه' : 'Alerte créée');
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
          <h1 className="text-[22px] font-semibold text-[#18181B] tracking-tight">
            {kind === 'bdc' ? t.navBdc : t.navAo}
          </h1>
          <p className="hidden sm:block text-[13px] text-[#71717A]">
            {kind === 'bdc' ? t.subtitleBdc : t.subtitleAo}
          </p>
        </div>

        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex-1 md:w-[320px] flex items-center">
            <Search className="w-4 h-4 text-[#71717A] absolute start-3 pointer-events-none" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-lg bg-white border border-[#ECEEF2] ps-9 pe-3 py-2 text-[13px] text-[#18181B] placeholder:text-[#9CA3AF] focus:border-[#1A4B84] focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] p-1 gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleLang('fr')}
              className={`rounded px-2 py-1 text-[12px] font-medium ${
                lang === 'fr' ? 'bg-white text-[#18181B] border border-[#ECEEF2]' : 'text-[#71717A]'
              }`}
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => onToggleLang('ar')}
              className={`rounded px-2 py-1 text-[12px] font-medium ${
                lang === 'ar' ? 'bg-white text-[#18181B] border border-[#ECEEF2]' : 'text-[#71717A]'
              }`}
            >
              العربية
            </button>
          </div>
        </div>
      </header>

      {/* Spacious 4-Card KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="rounded-[14px] bg-white border border-[#ECEEF2] p-4 lg:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[#71717A] text-[13px]">
            <FolderOpen className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.kpiOpen}</span>
          </div>
          <span className="text-[24px] font-semibold tabular-nums" dir="ltr">
            {kpi.open_count.toLocaleString('fr-FR')}
          </span>
        </article>

        <article className="rounded-[14px] bg-white border border-[#ECEEF2] p-4 lg:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[#71717A] text-[13px]">
            <Layers className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.kpiExclusive}</span>
          </div>
          <span className="text-[24px] font-semibold tabular-nums" dir="ltr">
            {kpi.exclusive_count.toLocaleString('fr-FR')}
          </span>
        </article>

        <article className="rounded-[14px] bg-white border border-[#ECEEF2] p-4 lg:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[#71717A] text-[13px]">
            <Clock className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.kpiClosing}</span>
          </div>
          <span className="text-[24px] font-semibold tabular-nums" dir="ltr">
            {kpi.closing_week.toLocaleString('fr-FR')}
          </span>
        </article>

        <article className="rounded-[14px] bg-white border border-[#ECEEF2] p-4 lg:p-5 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[#71717A] text-[13px]">
            <Wallet className="w-4 h-4 shrink-0" />
            <span className="truncate">{t.kpiVolume}</span>
          </div>
          <span className="text-[22px] lg:text-[24px] font-semibold tabular-nums" dir="ltr">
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
                onClick={() => setForMeActive((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border whitespace-nowrap shrink-0 ${
                  forMeActive
                    ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                    : 'bg-white border-[#ECEEF2] text-[#52525B]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#1A4B84]" />
                <span>{t.forMe}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setOpenPopover(openPopover === 'source' ? null : 'source')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border whitespace-nowrap shrink-0 ${
                selectedSources.length > 0
                  ? 'bg-[#EFF4FA] border-[#1A4B84]/40 text-[#1A4B84]'
                  : 'bg-white border-[#ECEEF2] text-[#18181B]'
              }`}
            >
              <span>
                {selectedSources.length === 0
                  ? lang === 'ar' ? 'المصدر: الكل' : 'Source: Toutes'
                  : lang === 'ar' ? `المصادر (${selectedSources.length})` : `Sources (${selectedSources.length})`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#71717A]" />
            </button>

            <button
              type="button"
              onClick={() => setOpenPopover(openPopover === 'sector' ? null : 'sector')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border whitespace-nowrap shrink-0 ${
                selectedSectors.length > 0
                  ? 'bg-[#EFF4FA] border-[#1A4B84]/40 text-[#1A4B84]'
                  : 'bg-white border-[#ECEEF2] text-[#18181B]'
              }`}
            >
              <span>
                {selectedSectors.length === 0
                  ? lang === 'ar' ? 'قطاع النشاط' : "Secteur d'activité"
                  : lang === 'ar' ? `القطاعات (${selectedSectors.length})` : `Secteurs (${selectedSectors.length})`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#71717A]" />
            </button>

            <button
              type="button"
              onClick={() => setOpenPopover(openPopover === 'region' ? null : 'region')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium border whitespace-nowrap shrink-0 ${
                selectedRegions.length > 0
                  ? 'bg-[#EFF4FA] border-[#1A4B84]/40 text-[#1A4B84]'
                  : 'bg-white border-[#ECEEF2] text-[#18181B]'
              }`}
            >
              <span>
                {selectedRegions.length === 0
                  ? lang === 'ar' ? 'الجهة: 12 جهة' : 'Région: 12 régions'
                  : lang === 'ar' ? `الجهات (${selectedRegions.length})` : `Régions (${selectedRegions.length})`}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#71717A]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setHideCancelled((v) => !v);
                setPage(1);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#ECEEF2] px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap shrink-0"
            >
              <Check className={`w-3.5 h-3.5 ${hideCancelled ? 'text-[#059669]' : 'text-[#9CA3AF]'}`} />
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
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#F4F5F7] px-3 py-1.5 text-[12px] font-medium text-[#52525B] whitespace-nowrap shrink-0"
              >
                <X className="w-3 h-3" />
                <span>Réinitialiser</span>
              </button>
            )}
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
            <span className="text-[13px] text-[#71717A] tabular-nums" dir="ltr">
              {total.toLocaleString('fr-FR')} {lang === 'ar' ? 'صفقة' : 'marchés'}
            </span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="rounded-full bg-white border border-[#ECEEF2] px-3.5 py-1.5 text-[13px] font-medium text-[#18181B]"
            >
              <option value="deadline_asc">{lang === 'ar' ? 'الأقرب إغلاقاً' : 'Clôture proche'}</option>
              <option value="recent">{lang === 'ar' ? 'الأحدث تحديثاً' : 'Récemment mis à jour'}</option>
              <option value="budget_desc">{lang === 'ar' ? 'الأعلى تقديراً' : 'Montant décroissant'}</option>
            </select>
          </div>
        </div>

        {/* Searchable Popovers */}
        {openPopover === 'source' && (
          <div className="rounded-xl bg-white border border-[#ECEEF2] p-4 shadow-sm flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold">Filtrer par portail (1, plusieurs ou tous)</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSources([])}
                  className="rounded-full bg-[#F4F5F7] px-3 py-1 text-[12px] font-medium"
                >
                  Toutes les sources
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedSources(
                      facets.sources.filter((s) => s.overlap_mode === 'exclusive').map((s) => s.code)
                    )
                  }
                  className="rounded-full bg-[#EEF2FF] text-[#3730A3] px-3 py-1 text-[12px] font-medium"
                >
                  EEPs Exclusifs hors PMMP
                </button>
                <button
                  type="button"
                  onClick={() => setOpenPopover(null)}
                  className="text-[12px] text-[#1A4B84] font-medium px-2"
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
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 cursor-pointer text-[13px] ${
                      checked ? 'bg-[#EFF4FA] border-[#1A4B84]' : 'border-[#ECEEF2]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCsv(selectedSources, s.code, setSelectedSources)}
                      />
                      <span className="truncate">{s.name}</span>
                    </span>
                    <span className="text-[12px] text-[#71717A] tabular-nums">{s.tender_count}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {openPopover === 'sector' && (
          <div className="rounded-xl bg-white border border-[#ECEEF2] p-4 shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <input
                type="search"
                value={sectorQuery}
                onChange={(e) => setSectorQuery(e.target.value)}
                placeholder="Rechercher un secteur, domaine ou nature BDC..."
                className="flex-1 max-w-md rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-1.5 text-[13px]"
              />
              <button type="button" onClick={() => setOpenPopover(null)} className="text-[12px] text-[#1A4B84] font-medium">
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
                      className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 cursor-pointer text-[13px] ${
                        checked ? 'bg-[#EFF4FA] border-[#1A4B84]' : 'border-[#ECEEF2]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCsv(selectedSectors, s.code, setSelectedSectors)}
                        />
                        <span className={`${!s.parent_id ? 'font-medium' : 'ps-2 text-[#52525B]'} truncate`}>
                          {lang === 'ar' && s.name_ar ? s.name_ar : s.name_fr}
                        </span>
                      </span>
                      <span className="text-[12px] text-[#71717A] tabular-nums">{s.tender_count}</span>
                    </label>
                  );
                })}
            </div>
          </div>
        )}

        {openPopover === 'region' && (
          <div className="rounded-xl bg-white border border-[#ECEEF2] p-4 shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">12 Régions du Maroc</span>
              <button type="button" onClick={() => setOpenPopover(null)} className="text-[12px] text-[#1A4B84] font-medium">
                Fermer
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {facets.regions.map((r) => {
                const checked = selectedRegions.includes(r.code);
                return (
                  <label
                    key={r.code}
                    className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 cursor-pointer text-[13px] ${
                      checked ? 'bg-[#EFF4FA] border-[#1A4B84]' : 'border-[#ECEEF2]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCsv(selectedRegions, r.code, setSelectedRegions)}
                      />
                      <span className="truncate">{lang === 'ar' ? r.name_ar : r.name_fr}</span>
                    </span>
                    <span className="text-[12px] text-[#71717A] tabular-nums">{r.tender_count}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Co-planar 60/40 Split */}
      <div className="grid grid-cols-1 lg:grid-cols-[60fr_40fr] gap-6 items-start min-w-0">
        {/* Feed */}
        <section className="flex flex-col gap-4 min-w-0">
          {loading ? (
            <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center text-[14px] text-[#71717A]">
              Chargement des marchés...
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center text-[14px] text-[#71717A]">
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
                    setSelectedId(item.id);
                    setMobileDetailOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      setSelectedId(item.id);
                      setMobileDetailOpen(true);
                    }
                  }}
                  className={`rounded-[14px] bg-white p-4 lg:p-5 flex flex-col gap-3 cursor-pointer transition-colors min-w-0 ${
                    selected
                      ? 'border-[1.5px] border-[#1A4B84]'
                      : 'border border-[#ECEEF2] hover:border-[#D4D8E0]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.reference && (
                        <span className="rounded-md bg-[#F4F5F7] px-2 py-0.5 text-[12px] font-medium tabular-nums" dir="ltr">
                          {item.reference}
                        </span>
                      )}
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                          item.overlap_mode === 'exclusive'
                            ? 'bg-[#EEF2FF] text-[#3730A3]'
                            : 'bg-[#F4F5F7] text-[#52525B]'
                        }`}
                      >
                        {item.primary_source_name}
                        {linkedCount > 1 ? ` · Multi (${linkedCount})` : ''}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                          item.status === 'cancelled'
                            ? 'bg-[#FEF2F2] text-[#B91C1C]'
                            : item.status === 'modified'
                            ? 'bg-[#FEF3C7] text-[#92400E]'
                            : 'bg-[#ECFDF5] text-[#047857]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.status === 'cancelled'
                              ? 'bg-[#DC2626]'
                              : item.status === 'modified'
                              ? 'bg-[#B45309]'
                              : 'bg-[#059669]'
                          }`}
                        />
                        <span>
                          {item.status === 'cancelled'
                            ? lang === 'ar' ? 'ملغى' : 'Annulé'
                            : item.status === 'modified'
                            ? lang === 'ar' ? 'تعديل' : 'Rectificatif'
                            : lang === 'ar' ? 'جاري' : 'En cours'}
                        </span>
                      </span>
                    </div>
                    <span className="text-[12px] text-[#71717A] tabular-nums" dir="ltr">
                      {countdown ? `${countdown} · ` : ''}
                      {formatShortDate(item.deadline_at)}
                    </span>
                  </div>

                  <h2 className="text-[15px] font-semibold leading-snug text-[#18181B] line-clamp-2" dir="auto">
                    {item.title}
                  </h2>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="text-[13px] text-[#52525B]" dir="auto">
                      {item.buyer_name || item.primary_source_name}
                      {item.region_name_fr ? ` · ${lang === 'ar' && item.region_name_ar ? item.region_name_ar : item.region_name_fr}` : ''}
                    </span>
                    <div className="flex items-center gap-2 shrink-0 text-[13px] tabular-nums" dir="ltr">
                      {item.estimation_mad ? (
                        <span className="font-semibold text-[#18181B]">{formatMad(item.estimation_mad, item.currency)}</span>
                      ) : item.caution_mad ? (
                        <span className="font-semibold text-[#18181B]">Caution {formatMad(item.caution_mad, item.currency)}</span>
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
                className="rounded-lg bg-white border border-[#ECEEF2] px-3.5 py-1.5 text-[13px] disabled:opacity-50"
              >
                Précédent
              </button>
              <span className="text-[13px] text-[#71717A] tabular-nums">
                Page {page} / {Math.ceil(total / 20)}
              </span>
              <button
                type="button"
                disabled={page * 20 >= total}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg bg-white border border-[#ECEEF2] px-3.5 py-1.5 text-[13px] disabled:opacity-50"
              >
                Suivant
              </button>
            </div>
          )}
        </section>

        {/* Right Docked Detail Pane (overlay sheet on < lg when selected) */}
        <aside
          className={`${
            mobileDetailOpen
              ? 'fixed inset-0 z-40 overflow-y-auto bg-[#FCFCFD] p-4 pb-24 lg:static lg:inset-auto lg:z-auto lg:overflow-visible lg:bg-white lg:p-6'
              : 'hidden lg:flex lg:p-6'
          } rounded-none lg:rounded-[14px] bg-white border border-[#ECEEF2] flex-col gap-5 min-w-0`}
        >
          {mobileDetailOpen && (
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="lg:hidden self-start inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-3 py-1.5 text-[13px] font-medium"
            >
              <X className="w-4 h-4" />
              <span>{lang === 'ar' ? 'العودة إلى النتائج' : 'Retour aux résultats'}</span>
            </button>
          )}
          {!activeTender ? (
            <p className="text-[14px] text-[#71717A]">Sélectionnez un marché pour afficher ses détails.</p>
          ) : (
            <>
              <header className="flex flex-col gap-2.5 pb-4 border-b border-[#ECEEF2]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#EEF2FF] text-[#3730A3] px-2.5 py-1 text-[12px] font-medium">
                    {activeTender.primary_source_name}
                  </span>
                  <span className="text-[12px] text-[#71717A] tabular-nums" dir="ltr">
                    {activeTender.reference || '—'}
                  </span>
                </div>
                <h2 className="text-[18px] font-semibold leading-snug text-[#18181B]" dir="auto">
                  {activeTender.title}
                </h2>
                <p className="text-[13px] text-[#52525B]" dir="auto">
                  {activeTender.buyer_name || activeTender.primary_source_name}
                  {activeTender.location_raw ? ` · ${activeTender.location_raw}` : ''}
                </p>
              </header>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-[#F8F9FB] p-3 flex flex-col gap-0.5">
                  <span className="text-[12px] text-[#71717A]">{t.caution}</span>
                  <span className="text-[14px] font-semibold tabular-nums" dir="ltr">
                    {formatMad(activeTender.caution_mad, activeTender.currency)}
                  </span>
                </div>
                <div className="rounded-lg bg-[#F8F9FB] p-3 flex flex-col gap-0.5">
                  <span className="text-[12px] text-[#71717A]">{t.deadline}</span>
                  <span className="text-[14px] font-semibold tabular-nums" dir="ltr">
                    {formatShortDate(activeTender.deadline_at)}
                  </span>
                </div>
                <div className="rounded-lg bg-[#F8F9FB] p-3 flex flex-col gap-0.5">
                  <span className="text-[12px] text-[#71717A]">{t.estimation}</span>
                  <span className="text-[14px] font-semibold tabular-nums" dir="ltr">
                    {formatMad(activeTender.estimation_mad, activeTender.currency)}
                  </span>
                </div>
                <div className="rounded-lg bg-[#F8F9FB] p-3 flex flex-col gap-0.5">
                  <span className="text-[12px] text-[#71717A]">{t.modality}</span>
                  <span className="text-[14px] font-semibold uppercase">
                    {activeTender.procedure_type || 'AOO'}
                  </span>
                </div>
              </div>

              {p25 && p75 && (
                <section className="rounded-lg bg-white border border-[#ECEEF2] p-4 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-medium">{t.benchmarkTitle}</span>
                    <span className="text-[13px] font-semibold text-[#1A4B84] tabular-nums" dir="ltr">
                      {formatMad(p25)} – {formatMad(p75)}
                    </span>
                  </div>
                  <div className="relative h-2 w-full rounded-full bg-[#F4F5F7] overflow-hidden">
                    <div className="absolute top-0 bottom-0 left-1/4 w-1/2 rounded-full bg-[#EFF4FA] border border-[#1A4B84]/40" />
                    <div className="absolute top-0 bottom-0 left-1/2 w-1 rounded-full bg-[#1A4B84]" />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[12px] text-[#71717A] tabular-nums" dir="ltr">
                    <span>P25: {formatMad(p25)}</span>
                    <span>P75: {formatMad(p75)}</span>
                  </div>
                </section>
              )}

              <div className="flex flex-col gap-2">
                <a
                  href={activeTender.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1A4B84] text-white px-4 py-2.5 text-[14px] font-medium hover:bg-[#143A66]"
                >
                  <Download className="w-4 h-4" />
                  <span>{t.downloadDce}</span>
                </a>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleFollow(activeTender.id)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-3 py-2 text-[13px] font-medium hover:bg-[#F8F9FB]"
                  >
                    <Bookmark className="w-4 h-4 text-[#71717A]" />
                    <span>{t.follow}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAlertFromTender(activeTender)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-3 py-2 text-[13px] font-medium hover:bg-[#F8F9FB]"
                  >
                    <Bell className="w-4 h-4 text-[#71717A]" />
                    <span>{t.createAlert}</span>
                  </button>
                </div>

                {actionToast && <p className="text-[12px] text-[#1A4B84] font-medium">{actionToast}</p>}

                <a
                  href={activeTender.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] font-medium text-[#1A4B84] hover:underline pt-1"
                >
                  <span>{t.officialPortal}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {detail?.documents && detail.documents.length > 0 && (
                <section className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] p-3.5 flex flex-col gap-2">
                  <span className="text-[12.5px] font-semibold text-[#18181B]">
                    Pièces & Dossiers ({detail.documents.length})
                  </span>
                  <div className="flex flex-col gap-1.5">
                    {detail.documents.slice(0, 6).map((doc) => (
                      <a
                        key={doc.id}
                        href={doc.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 rounded-md bg-white border border-[#ECEEF2] px-2.5 py-1.5 text-[12px] text-[#1A4B84] hover:border-[#1A4B84]/40 transition-colors"
                      >
                        <span className="truncate">{doc.title || doc.doc_type.toUpperCase()}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {detail?.linked_sources && detail.linked_sources.length > 1 && (
                <section className="rounded-lg bg-white border border-[#ECEEF2] p-3.5 flex flex-col gap-1.5">
                  <span className="text-[12px] font-medium text-[#71717A]">
                    Publié sur plusieurs portails (dédupliqué)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.linked_sources.map((ls) => (
                      <a
                        key={ls.code}
                        href={ls.url || activeTender.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#F4F5F7] px-2.5 py-1 text-[11.5px] font-medium text-[#18181B] hover:text-[#1A4B84]"
                      >
                        <span>{ls.name}</span>
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {detail?.versions && detail.versions.length > 0 && (
                <section className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] p-3 flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-[#92400E]">
                    Historique & Rectificatifs ({detail.versions.length})
                  </span>
                  {detail.versions.slice(0, 3).map((v) => (
                    <span key={v.version_no} className="text-[11.5px] text-[#92400E] tabular-nums">
                      v{v.version_no} · {v.change_type} · {formatShortDate(v.detected_at)}
                    </span>
                  ))}
                </section>
              )}

              <footer className="pt-3 border-t border-[#ECEEF2]">
                <p className="text-[12px] text-[#71717A] leading-relaxed">{t.disclaimer}</p>
              </footer>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
