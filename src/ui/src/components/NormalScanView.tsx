import {
  ArrowRight,
  Bell,
  Building2,
  ExternalLink,
  Filter,
  Globe2,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Tag,
  Zap,
} from 'lucide-react';
import { Orb } from '@yogesharc/thinking-orbs';
import { useEffect, useState } from 'react';
import {
  daysCountdown,
  fetchAiPreferences,
  formatMad,
  formatShortDate,
  runNormalScan,
  saveAiPreferences,
} from '../api';
import type { AiPreferences, FacetsResponse, NormalScanResponse, ViewKey } from '../types';

interface NormalScanViewProps {
  onNavigate: (view: ViewKey) => void;
  onOpenInFeed: (q: string) => void;
}

type NormalFilterTab = 'all' | 'Haute' | 'ao' | 'bdc';

export function NormalScanView({ onNavigate, onOpenInFeed }: NormalScanViewProps) {
  const [data, setData] = useState<NormalScanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NormalFilterTab>('all');

  async function triggerScan() {
    setLoading(true);
    setError(null);
    try {
      const res = await runNormalScan('fr');
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Impossible de lancer le scan Normal');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void triggerScan();
  }, []);

  const items = data?.items ?? [];
  const filteredItems = items.filter((it) => {
    if (activeTab === 'Haute') return it.priority_tier === 'Haute';
    if (activeTab === 'ao') return it.tender_kind === 'ao';
    if (activeTab === 'bdc') return it.tender_kind === 'bdc';
    return true;
  });
  const highCount = items.filter((it) => it.priority_tier === 'Haute').length;

  return (
    <div className="flex-1 px-4 py-6 lg:px-10 lg:py-8 pb-24 md:pb-10 flex flex-col gap-6 max-w-[1160px] w-full mx-auto min-w-0">
      {/* Minimal Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#F4F4F2]">
            Scan Normal
          </h1>
          <p className="text-[13px] text-[#8F9490]">
            Opportunités actives classées par pertinence sur votre profil
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('ai-settings')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[13px] font-medium text-[#F4F4F2] hover:bg-white/[0.07] hover:border-white/[0.16] transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#FACC15]" />
            <span>Réglages IA</span>
          </button>
          <button
            type="button"
            onClick={triggerScan}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] text-[#0D0E0D] px-3.5 py-1.5 text-[13px] font-semibold hover:bg-[#FDE047] transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
        </div>
      </header>

      {error ? (
        <div className="rounded-xl bg-white/[0.04] border border-white/[0.09] p-6 flex flex-col gap-3">
          <p className="text-[14px] text-red-300 font-medium">{error}</p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="self-start rounded-lg bg-[#FACC15] text-[#0D0E0D] px-4 py-2 text-[13px] font-semibold hover:bg-[#FDE047] transition-colors"
          >
            Se connecter / Configurer mon profil
          </button>
        </div>
      ) : loading ? (
        <div className="rounded-xl bg-white/[0.04] border border-white/[0.09] p-10 flex items-center justify-center gap-2.5 text-[14px] text-[#8F9490]">
          <Orb state="working" variant="gyro" size={20} className="text-[#FACC15] shrink-0" />
          <span className="text-[#F4F4F2] font-medium animate-pulse">Analyse des opportunités du mois en cours...</span>
        </div>
      ) : data ? (
        <>
          {/* Dark Hairline Modular Summary Strip */}
          <section className="rounded-xl bg-white/[0.04] border border-white/[0.09] p-4 sm:p-5 flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 border-b border-white/[0.09] pb-3.5">
              <div className="flex flex-col">
                <span className="text-[12px] text-[#8F9490]">Fenêtre active</span>
                <span className="text-[18px] font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
                  {data.horizon_days} jours
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[12px] text-[#8F9490]">Sélection retenue</span>
                <span className="text-[18px] font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
                  {items.length} <span className="text-[13px] font-normal text-[#8F9490]">({data.ao_count} AO · {data.bdc_count} BDC)</span>
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[12px] text-[#8F9490]">Priorités hautes</span>
                <span className="text-[18px] font-semibold text-[#FACC15] tabular-nums" dir="ltr">
                  {highCount}
                </span>
              </div>
            </div>
            <p className="text-[14px] leading-relaxed text-[#8F9490]">{data.summary}</p>
          </section>

          {/* Modular Filter Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-lg bg-white/[0.04] border border-white/[0.09] p-0.5 gap-1 overflow-x-auto no-scrollbar max-w-full">
              {(
                [
                  { id: 'all', label: `Tous (${items.length})` },
                  { id: 'Haute', label: `Haute priorité (${highCount})` },
                  { id: 'ao', label: `AO (${data.ao_count})` },
                  { id: 'bdc', label: `BDC (${data.bdc_count})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    activeTab === tab.id
                      ? 'bg-[#1B3028] border border-[#2E5244] text-[#F4F4F2]'
                      : 'border border-transparent text-[#8F9490] hover:text-[#F4F4F2]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="text-[12.5px] text-[#8F9490] tabular-nums">
              {filteredItems.length} résultat(s) affiché(s)
            </span>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-xl bg-white/[0.04] border border-white/[0.09] p-8 flex flex-col items-center text-center gap-3">
              <p className="text-[14px] text-[#8F9490]">Aucune opportunité dans cette catégorie.</p>
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className="rounded-lg bg-[#1B3028] border border-[#2E5244] text-[#F4F4F2] px-3.5 py-1.5 text-[13px] font-medium hover:bg-[#234035] transition-colors"
              >
                Afficher toute la sélection
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {filteredItems.map((item) => {
                const countdown = daysCountdown(item.deadline_at);
                const dotColor =
                  item.priority_tier === 'Haute'
                    ? 'bg-[#FACC15]'
                    : item.priority_tier === 'Moyenne'
                    ? 'bg-[#34D399]'
                    : 'bg-[#8F9490]';

                return (
                  <article
                    key={item.id}
                    className="rounded-xl bg-white/[0.04] border border-white/[0.09] px-4 sm:px-5 py-4 flex flex-col gap-3 hover:border-white/[0.18] hover:bg-white/[0.06] transition-colors min-w-0"
                  >
                    {/* Zone 1: Clean Top Meta Line */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#F4F4F2] tabular-nums" dir="ltr">
                          <span className={`w-2 h-2 rounded-full ${dotColor}`} />
                          <span>{item.priority_score}</span>
                        </span>
                        <span className="text-white/[0.18]">·</span>
                        <span className="font-medium text-[#FACC15] tabular-nums" dir="ltr">
                          {item.reference || item.tender_kind.toUpperCase()}
                        </span>
                        <span className="text-[#8F9490] truncate">
                          {item.primary_source_name}
                        </span>
                        <span className="rounded bg-[#1B3028] border border-[#2E5244] px-1.5 py-0.5 text-[11px] font-medium uppercase text-[#F4F4F2]">
                          {item.tender_kind}
                        </span>
                      </div>
                      <span className="text-[12px] text-[#8F9490] tabular-nums whitespace-nowrap" dir="ltr">
                        {formatShortDate(item.deadline_at)}
                        {countdown ? <strong className="ms-1.5 font-semibold text-[#FACC15]">{countdown}</strong> : null}
                      </span>
                    </div>

                    {/* Zone 2: Comfortable Readable Title + Match Criteria */}
                    <div className="flex flex-col gap-1.5">
                      <h2 className="text-[15px] font-medium text-[#F4F4F2] leading-snug" dir="auto">
                        {item.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#8F9490]">
                        {item.buyer_name && <span className="truncate max-w-full sm:max-w-md">{item.buyer_name}</span>}
                        {item.match_reasons.slice(0, 3).map((reason) => (
                          <span
                            key={reason}
                            className="rounded-full bg-white/[0.04] border border-white/[0.09] px-2.5 py-0.5 text-[11.5px] text-[#8F9490]"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Zone 3: Aligned Financials & Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-white/[0.08] text-[12.5px]">
                      <div className="flex flex-wrap items-center gap-4 sm:gap-5 text-[#8F9490] tabular-nums" dir="ltr">
                        <span>
                          Est. TTC :{' '}
                          <strong className="text-[#F4F4F2] font-semibold">
                            {item.estimation_mad ? formatMad(item.estimation_mad, item.currency) : 'Non pub.'}
                          </strong>
                        </span>
                        <span>
                          Caution :{' '}
                          <strong className="text-[#F4F4F2] font-semibold">
                            {item.caution_mad ? formatMad(item.caution_mad, item.currency) : 'Non pub.'}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => onOpenInFeed(item.reference || item.title.slice(0, 32))}
                          className="inline-flex items-center gap-1 text-[#FACC15] font-medium hover:underline"
                        >
                          <span>Détails</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        {/^https?:\/\//i.test(item.source_url || '') && (
                          <a
                            href={item.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#8F9490] hover:text-[#F4F4F2] transition-colors"
                          >
                            <span>Portail</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

interface AiSettingsViewProps {
  facets: FacetsResponse;
  onNavigate: (view: ViewKey) => void;
}

const DEFAULT_PREFS: AiPreferences = {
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

type SettingsSection = 'general' | 'budget' | 'sources' | 'keywords' | 'instructions';

export function AiSettingsView({ facets, onNavigate }: AiSettingsViewProps) {
  const [prefs, setPrefs] = useState<AiPreferences>(DEFAULT_PREFS);
  const [includeText, setIncludeText] = useState('');
  const [excludeText, setExcludeText] = useState('');
  const [section, setSection] = useState<SettingsSection>('general');
  const [settingSearch, setSettingSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    fetchAiPreferences()
      .then((res) => {
        setPrefs(res.preferences);
        setIncludeText(res.preferences.include_keywords.join(', '));
        setExcludeText(res.preferences.exclude_keywords.join(', '));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(runAfter = false) {
    setSaving(true);
    setToast(null);
    try {
      const payload: AiPreferences = {
        ...prefs,
        include_keywords: includeText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 20),
        exclude_keywords: excludeText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 20),
      };
      const saved = await saveAiPreferences(payload);
      setPrefs(saved);
      setToast('Modifications enregistrées');
      if (runAfter) onNavigate('normal');
    } catch (e) {
      setToast(e instanceof Error ? e.message : 'Erreur de sauvegarde');
    } finally {
      setSaving(false);
    }
  }

  function toggleKind(kind: 'ao' | 'bdc') {
    const exists = prefs.include_kinds.includes(kind);
    const next = exists ? prefs.include_kinds.filter((k) => k !== kind) : [...prefs.include_kinds, kind];
    if (next.length > 0) setPrefs({ ...prefs, include_kinds: next });
  }

  function toggleSource(code: string) {
    const exists = prefs.preferred_source_codes.includes(code);
    setPrefs({
      ...prefs,
      preferred_source_codes: exists
        ? prefs.preferred_source_codes.filter((c) => c !== code)
        : [...prefs.preferred_source_codes, code],
    });
  }

  const OrbNavIcon = ({ className }: { className?: string }) => (
    <Orb state="idle" size={16} paused className={className} />
  );

  const navItems: Array<{ id: SettingsSection; label: string; icon: typeof SlidersHorizontal | typeof OrbNavIcon }> = [
    { id: 'general', label: 'Général & Priorité', icon: SlidersHorizontal },
    { id: 'budget', label: 'Budget & Délais', icon: Filter },
    { id: 'sources', label: 'Portails suivis', icon: Globe2 },
    { id: 'keywords', label: 'Mots-clés', icon: Tag },
    { id: 'instructions', label: 'Instructions IA', icon: OrbNavIcon },
  ];

  const q = settingSearch.trim().toLowerCase();
  const visibleSections = q
    ? navItems.filter((item) => item.label.toLowerCase().includes(q))
    : navItems;

  return (
    <div className="flex-1 px-4 py-6 lg:px-10 lg:py-8 pb-24 md:pb-10 max-w-[1040px] w-full mx-auto flex flex-col gap-6 min-w-0">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.09] pb-4">
        <h1 className="text-[20px] font-semibold tracking-tight text-[#F4F4F2]">
          Paramètres
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {toast && <span className="text-[12.5px] font-medium text-[#FACC15]">{toast}</span>}
          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] border border-white/[0.09] px-3.5 py-1.5 text-[13px] font-medium text-[#F4F4F2] hover:bg-white/[0.08] transition-colors disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Enregistrer</span>
          </button>
          <button
            type="button"
            onClick={() => handleSave(true)}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] text-[#0D0E0D] px-3.5 py-1.5 text-[13px] font-semibold hover:bg-[#FDE047] transition-colors disabled:opacity-50"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Lancer Normal</span>
          </button>
        </div>
      </header>

      {loading ? (
        <div className="py-12 text-[14px] text-[#8F9490]">Chargement...</div>
      ) : (
        <div className="flex flex-col md:flex-row gap-8 items-start">
          {/* Left Settings Sidebar */}
          <aside className="w-full md:w-56 shrink-0 flex flex-col gap-3">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#8F9490] absolute start-3 pointer-events-none" />
              <input
                type="search"
                value={settingSearch}
                onChange={(e) => setSettingSearch(e.target.value)}
                placeholder="Rechercher"
                className="w-full rounded-lg bg-white/[0.04] border border-white/[0.09] focus:border-[#FACC15]/70 focus:bg-white/[0.06] ps-8 pe-3 py-1.5 text-[13px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:outline-none"
              />
            </div>

            <nav className="flex md:flex-col gap-1 overflow-x-auto no-scrollbar max-w-full">
              {visibleSections.map(({ id, label, icon: Icon }) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSection(id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#1B3028] border border-[#2E5244] text-[#F4F4F2] font-medium'
                        : 'border border-transparent text-[#8F9490] hover:bg-white/[0.04] hover:text-[#F4F4F2]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-[#8F9490]'}`} />
                    <span>{label}</span>
                  </button>
                );
              })}
              <div className="hidden md:block my-2 border-t border-white/[0.09]" />
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="hidden md:flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] text-[#8F9490] hover:bg-white/[0.04] hover:text-[#F4F4F2] transition-colors"
              >
                <Building2 className="w-4 h-4 shrink-0 text-[#8F9490]" />
                <span>Profil entreprise</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('alerts')}
                className="hidden md:flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] text-[#8F9490] hover:bg-white/[0.04] hover:text-[#F4F4F2] transition-colors"
              >
                <Bell className="w-4 h-4 shrink-0 text-[#8F9490]" />
                <span>Notifications</span>
              </button>
            </nav>
          </aside>

          {/* Right Clean Hairline Settings Pane */}
          <main className="flex-1 min-w-0 w-full">
            {section === 'general' && (
              <section className="flex flex-col">
                <h2 className="text-[16px] font-semibold text-[#F4F4F2] pb-3">Général & Priorité</h2>
                <div className="divide-y divide-white/[0.09] border-t border-white/[0.09]">
                  <div className="py-4 flex items-center justify-between gap-4">
                    <span className="text-[14px] text-[#F4F4F2]">Inclure les Appels d&apos;offres (AO)</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.include_kinds.includes('ao')}
                      onClick={() => toggleKind('ao')}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                        prefs.include_kinds.includes('ao') ? 'bg-[#FACC15]' : 'bg-white/[0.14]'
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full transition-transform ${
                          prefs.include_kinds.includes('ao')
                            ? 'translate-x-5 bg-[#0D0E0D]'
                            : 'translate-x-0 bg-[#F4F4F2]'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="py-4 flex items-center justify-between gap-4">
                    <span className="text-[14px] text-[#F4F4F2]">Inclure les Bons de commande (BDC)</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={prefs.include_kinds.includes('bdc')}
                      onClick={() => toggleKind('bdc')}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors shrink-0 ${
                        prefs.include_kinds.includes('bdc') ? 'bg-[#FACC15]' : 'bg-white/[0.14]'
                      }`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full transition-transform ${
                          prefs.include_kinds.includes('bdc')
                            ? 'translate-x-5 bg-[#0D0E0D]'
                            : 'translate-x-0 bg-[#F4F4F2]'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[14px] text-[#F4F4F2]">Mode de classement prioritaire</span>
                    <select
                      value={prefs.priority_mode}
                      onChange={(e) =>
                        setPrefs({ ...prefs, priority_mode: e.target.value as AiPreferences['priority_mode'] })
                      }
                      className="rounded-lg bg-[#141615] border border-white/[0.12] px-3 py-1.5 text-[13px] text-[#F4F4F2] focus:outline-none focus:border-[#FACC15]/70"
                    >
                      <option value="balanced" className="bg-[#141615] text-[#F4F4F2]">Équilibré (Secteur + Urgence)</option>
                      <option value="urgency" className="bg-[#141615] text-[#F4F4F2]">Clôture la plus proche</option>
                      <option value="budget" className="bg-[#141615] text-[#F4F4F2]">Grands budgets d&apos;abord</option>
                      <option value="exclusive" className="bg-[#141615] text-[#F4F4F2]">Hors PMMP prioritaires</option>
                    </select>
                  </div>

                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[14px] text-[#F4F4F2]">Horizon d&apos;analyse du scan</span>
                    <select
                      value={prefs.horizon_days}
                      onChange={(e) => setPrefs({ ...prefs, horizon_days: Number(e.target.value) })}
                      className="rounded-lg bg-[#141615] border border-white/[0.12] px-3 py-1.5 text-[13px] text-[#F4F4F2] focus:outline-none focus:border-[#FACC15]/70"
                    >
                      <option value={14} className="bg-[#141615] text-[#F4F4F2]">14 jours</option>
                      <option value={30} className="bg-[#141615] text-[#F4F4F2]">30 jours</option>
                      <option value={60} className="bg-[#141615] text-[#F4F4F2]">60 jours</option>
                    </select>
                  </div>
                </div>
              </section>
            )}

            {section === 'budget' && (
              <section className="flex flex-col">
                <h2 className="text-[16px] font-semibold text-[#F4F4F2] pb-3">Budget & Délais</h2>
                <div className="divide-y divide-white/[0.09] border-t border-white/[0.09]">
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[14px] text-[#F4F4F2]">Délai minimum avant clôture (jours)</span>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={prefs.min_days_left}
                      onChange={(e) =>
                        setPrefs({
                          ...prefs,
                          min_days_left: Math.min(30, Math.max(0, Number(e.target.value) || 0)),
                        })
                      }
                      className="w-full sm:w-40 rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[13px] text-[#F4F4F2] text-end tabular-nums focus:bg-white/[0.06] focus:border-[#FACC15]/70 focus:outline-none"
                    />
                  </div>
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[14px] text-[#F4F4F2]">Budget minimum (DH TTC)</span>
                    <input
                      type="number"
                      min={0}
                      placeholder="Aucun"
                      value={prefs.min_budget_mad ?? ''}
                      onChange={(e) =>
                        setPrefs({ ...prefs, min_budget_mad: e.target.value ? Number(e.target.value) : null })
                      }
                      className="w-full sm:w-44 rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[13px] text-[#F4F4F2] placeholder:text-[#8F9490]/60 text-end tabular-nums focus:bg-white/[0.06] focus:border-[#FACC15]/70 focus:outline-none"
                    />
                  </div>
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <span className="text-[14px] text-[#F4F4F2]">Budget maximum (DH TTC)</span>
                    <input
                      type="number"
                      min={0}
                      placeholder="Illimité"
                      value={prefs.max_budget_mad ?? ''}
                      onChange={(e) =>
                        setPrefs({ ...prefs, max_budget_mad: e.target.value ? Number(e.target.value) : null })
                      }
                      className="w-full sm:w-44 rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[13px] text-[#F4F4F2] placeholder:text-[#8F9490]/60 text-end tabular-nums focus:bg-white/[0.06] focus:border-[#FACC15]/70 focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            )}

            {section === 'sources' && (
              <section className="flex flex-col gap-4">
                <h2 className="text-[16px] font-semibold text-[#F4F4F2]">Portails prioritaires</h2>
                <div className="flex flex-wrap gap-2 pt-3 border-t border-white/[0.09]">
                  {facets.sources.map((s) => {
                    const active = prefs.preferred_source_codes.includes(s.code);
                    return (
                      <button
                        key={s.code}
                        type="button"
                        onClick={() => toggleSource(s.code)}
                        className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                          active
                            ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                            : 'bg-white/[0.04] border-white/[0.09] text-[#8F9490] hover:border-white/[0.18] hover:text-[#F4F4F2]'
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {section === 'keywords' && (
              <section className="flex flex-col">
                <h2 className="text-[16px] font-semibold text-[#F4F4F2] pb-3">Mots-clés</h2>
                <div className="divide-y divide-white/[0.09] border-t border-white/[0.09]">
                  <div className="py-4 flex flex-col gap-2">
                    <label className="text-[14px] text-[#F4F4F2]">Mots-clés à prioriser</label>
                    <input
                      type="text"
                      value={includeText}
                      onChange={(e) => setIncludeText(e.target.value)}
                      placeholder="Ex : voirie, photovoltaïque, cybersécurité"
                      className="rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-2 text-[13px] text-[#F4F4F2] placeholder:text-[#8F9490]/60 focus:bg-white/[0.06] focus:border-[#FACC15]/70 focus:outline-none"
                    />
                  </div>
                  <div className="py-4 flex flex-col gap-2">
                    <label className="text-[14px] text-[#F4F4F2]">Mots-clés à exclure</label>
                    <input
                      type="text"
                      value={excludeText}
                      onChange={(e) => setExcludeText(e.target.value)}
                      placeholder="Ex : gardiennage, restauration, nettoyage"
                      className="rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-2 text-[13px] text-[#F4F4F2] placeholder:text-[#8F9490]/60 focus:bg-white/[0.06] focus:border-[#FACC15]/70 focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            )}

            {section === 'instructions' && (
              <section className="flex flex-col gap-3">
                <h2 className="text-[16px] font-semibold text-[#F4F4F2]">Instructions personnalisées</h2>
                <div className="border-t border-white/[0.09] pt-4">
                  <textarea
                    rows={4}
                    value={prefs.custom_instructions}
                    onChange={(e) => setPrefs({ ...prefs, custom_instructions: e.target.value })}
                    placeholder="Ex : Privilégier les marchés avec caution ≤ 50 000 DH et signaler les rectificatifs."
                    className="w-full rounded-lg bg-white/[0.04] border border-white/[0.09] px-3.5 py-2.5 text-[13.5px] text-[#F4F4F2] placeholder:text-[#8F9490]/60 focus:bg-white/[0.06] focus:border-[#FACC15]/70 focus:outline-none"
                  />
                </div>
              </section>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
