import {
  Bell,
  Check,
  Copy,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  createAlertRule,
  createTelegramLinkToken,
  deleteAccountData,
  deleteAlertRule,
  fetchAlerts,
  fetchFacets,
  fetchResults,
  fetchSaved,
  fetchTelegramStatus,
  formatMad,
  formatShortDate,
  removeSavedItem,
  sendTelegramTest,
  unlinkTelegram,
  updateAlertRule,
  updateSavedItem,
  type SavedStage,
} from '../api';
import { signOutNeonAuth } from '../auth';
import type {
  AlertRule,
  FacetsResponse,
  TelegramLinkTokenResponse,
  TelegramStatus,
  UserProfile,
  ViewKey,
} from '../types';

export function ResultsView() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  useEffect(() => {
    fetchResults().then((r) => setItems(r.items)).catch(() => {});
  }, []);

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6 min-w-0">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#F4F4F2]">
            Résultats, PV &amp; Attributions
          </h1>
          <p className="text-[13px] text-[#8F9490]">
            Historique des marchés attribués, montants retenus et extraits de PV.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        {items.length === 0 ? (
          <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center text-[14px] text-[#8F9490]">
            Les PV et résultats d&apos;attribution apparaîtront ici dès la synchronisation des résultats.
          </div>
        ) : (
          items.map((item) => {
            const offers = Array.isArray(item.offers)
              ? (item.offers as Array<{ bidder_name?: string; amount?: number | null; is_winner?: boolean; award_date?: string | null }>)
              : [];
            const winners = offers.filter((o) => o.is_winner);
            const shownOffers = (winners.length ? winners : offers).slice(0, 3);
            return (
              <article
                key={String(item.id)}
                className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] hover:border-white/[0.16] transition-colors p-4 sm:p-5 flex flex-col gap-2.5 min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#8F9490]">
                  <span className="rounded-full bg-[#1B3028] border border-[#2E5244] px-2.5 py-0.5 font-medium text-[#F4F4F2]">
                    {String(item.source_name || '')}
                  </span>
                  <div className="flex items-center gap-3 tabular-nums" dir="ltr">
                    {item.reference ? <span className="text-[#8F9490]">{String(item.reference)}</span> : null}
                    {item.source_url ? (
                      <a
                        href={String(item.source_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#FACC15] hover:underline font-medium"
                      >
                        Source ↗
                      </a>
                    ) : null}
                  </div>
                </div>
                <h2 className="text-[15px] font-semibold text-[#F4F4F2]" dir="auto">
                  {String(item.title || '')}
                </h2>
                {shownOffers.length > 0 ? (
                  <div className="flex flex-col gap-1.5 pt-2 border-t border-white/[0.09]">
                    {shownOffers.map((of, i) => (
                      <div key={i} className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                        <span className="font-medium text-[#6EE7B7]">
                          {of.is_winner ? 'Attributaire : ' : 'Offre : '}
                          <span className="text-[#F4F4F2]">{of.bidder_name || 'Non précisé'}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-[#FACC15]" dir="ltr">
                          {of.amount ? formatMad(of.amount) : formatMad(item.estimation_mad as number)}
                          {of.award_date ? ` · ${formatShortDate(of.award_date)}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-[13px] text-[#8F9490] tabular-nums" dir="ltr">
                    Estimation / Montant :{' '}
                    <strong className="font-medium text-[#F4F4F2]">
                      {formatMad(item.estimation_mad as number)}
                    </strong>
                  </span>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}

const STAGE_OPTIONS: Array<{ value: SavedStage; label: string; badgeClass: string }> = [
  { value: 'to_study', label: 'À étudier', badgeClass: 'bg-white/[0.06] text-[#F4F4F2] border border-white/[0.12]' },
  { value: 'preparing', label: 'En préparation', badgeClass: 'bg-[#FACC15]/15 text-[#FACC15] border border-[#FACC15]/30' },
  { value: 'submitted', label: 'Déposé', badgeClass: 'bg-[#1B3028] text-[#FACC15] border border-[#2E5244]' },
  { value: 'awarded', label: 'Attribué', badgeClass: 'bg-[#1B3028] text-[#6EE7B7] border border-[#2E5244]' },
  { value: 'archived', label: 'Archivé', badgeClass: 'bg-white/[0.04] text-[#8F9490] border border-white/[0.09]' },
];

export function SavedView({
  onNavigate,
}: {
  onNavigate: (v: ViewKey) => void;
}) {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [stageFilter, setStageFilter] = useState<SavedStage | 'all'>('all');
  const [busyTenderId, setBusyTenderId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchSaved()
      .then((res) => {
        setNeedsAuth(false);
        setErrorMsg(null);
        setItems(res);
      })
      .catch((err) => {
        if (err instanceof Error && err.message === 'AUTH_REQUIRED') {
          setNeedsAuth(true);
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Erreur lors du chargement des suivis');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleStageChange(tenderId: string, nextStage: SavedStage) {
    setErrorMsg(null);
    setBusyTenderId(tenderId);
    const previous = items;
    setItems((prev) =>
      prev.map((item) => (String(item.tender_id) === tenderId ? { ...item, stage: nextStage } : item))
    );
    try {
      await updateSavedItem(tenderId, nextStage);
    } catch (err) {
      setItems(previous);
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de mettre à jour le statut');
    } finally {
      setBusyTenderId(null);
    }
  }

  async function handleRemove(tenderId: string) {
    setErrorMsg(null);
    setBusyTenderId(tenderId);
    try {
      await removeSavedItem(tenderId);
      setItems((prev) => prev.filter((item) => String(item.tender_id) !== tenderId));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de retirer ce marché');
    } finally {
      setBusyTenderId(null);
    }
  }

  const visibleItems =
    stageFilter === 'all'
      ? items
      : items.filter((item) => String(item.stage || 'to_study') === stageFilter);

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#F4F4F2]">
            Mes suivis
          </h1>
          <p className="text-[13px] text-[#8F9490]">
            Pilotez l&apos;avancement de vos dossiers d&apos;appels d&apos;offres.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => onNavigate('ao')} className="text-[13px] font-medium text-[#FACC15] hover:underline">
            Parcourir les marchés
          </button>
        </div>
      </div>

      {!needsAuth && items.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 max-w-full">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
              stageFilter === 'all'
                ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                : 'bg-white/[0.04] border-white/[0.09] text-[#8F9490] hover:text-[#F4F4F2]'
            }`}
          >
            Tous ({items.length})
          </button>
          {STAGE_OPTIONS.map((opt) => {
            const count = items.filter((i) => String(i.stage || 'to_study') === opt.value).length;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStageFilter(opt.value)}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border whitespace-nowrap shrink-0 transition-colors ${
                  stageFilter === opt.value
                    ? 'bg-[#1B3028] border-[#2E5244] text-[#F4F4F2]'
                    : 'bg-white/[0.04] border-white/[0.09] text-[#8F9490] hover:text-[#F4F4F2]'
                }`}
              >
                {opt.label} ({count})
              </button>
            );
          })}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/25 px-4 py-3 text-[13px] text-red-300">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center text-[14px] text-[#8F9490]">
          Chargement de vos suivis...
        </div>
      ) : needsAuth ? (
        <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[14px] text-[#8F9490]">
            Connectez-vous pour synchroniser et retrouver vos appels d&apos;offres suivis sur tous vos appareils.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="rounded-lg bg-[#FACC15] text-[#0D0E0D] px-4 py-2 text-[13px] font-semibold hover:bg-[#FDE047] transition-colors"
          >
            Se connecter / Créer un compte
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center text-[14px] text-[#8F9490]">
          Aucun marché suivi pour l&apos;instant. Cliquez sur « Suivre » depuis une fiche pour l&apos;ajouter ici.
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center text-[14px] text-[#8F9490]">
          Aucun marché dans cette étape du pipeline.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {visibleItems.map((s) => {
            const tenderId = String(s.tender_id || s.id);
            const currentStage = (String(s.stage || 'to_study') as SavedStage);
            const stageMeta = STAGE_OPTIONS.find((o) => o.value === currentStage) || STAGE_OPTIONS[0];
            const isBusy = busyTenderId === tenderId;

            return (
              <div
                key={String(s.id)}
                className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] hover:border-white/[0.16] transition-colors p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0"
              >
                <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#8F9490]">
                    <span className="rounded-full bg-white/[0.06] border border-white/[0.09] px-2.5 py-0.5 font-medium text-[#F4F4F2]">
                      {String(s.source_name || '')}
                    </span>
                    {s.reference ? (
                      <span className="tabular-nums text-[#8F9490]" dir="ltr">
                        {String(s.reference)}
                      </span>
                    ) : null}
                    <span className={`rounded-full px-2.5 py-0.5 font-medium ${stageMeta.badgeClass}`}>
                      {stageMeta.label}
                    </span>
                    {s.deadline_at ? (
                      <span className="tabular-nums" dir="ltr">
                        · Clôture {formatShortDate(s.deadline_at as string)}
                      </span>
                    ) : null}
                  </div>

                  <h2 className="text-[15px] font-semibold text-[#F4F4F2]" dir="auto">
                    {String(s.title || '')}
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-[#8F9490]">
                    {s.buyer_name ? <span dir="auto">{String(s.buyer_name)}</span> : null}
                    {s.estimation_mad ? (
                      <span className="font-medium text-[#F4F4F2] tabular-nums" dir="ltr">
                        Est. {formatMad(s.estimation_mad as number)}
                      </span>
                    ) : null}
                    {s.source_url ? (
                      <a
                        href={String(s.source_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#FACC15] hover:underline font-medium"
                      >
                        Source ↗
                      </a>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                  <select
                    aria-label="Étape du pipeline"
                    value={currentStage}
                    disabled={isBusy}
                    onChange={(e) => handleStageChange(tenderId, e.target.value as SavedStage)}
                    className="rounded-lg bg-[#141615] border border-white/[0.12] px-3 py-1.5 text-[13px] font-medium text-[#F4F4F2] focus:border-[#FACC15]/70 focus:outline-none disabled:opacity-50"
                  >
                    {STAGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#141615] text-[#F4F4F2]">
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRemove(tenderId)}
                    aria-label="Retirer du suivi"
                    title="Retirer du suivi"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[13px] font-medium text-[#8F9490] hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-300 transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Retirer</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface AlertFormState {
  id: number | null;
  name: string;
  query_text: string;
  exclude_keywords_text: string;
  tender_kinds: Array<'ao' | 'bdc' | 'donor'>;
  use_profile_sectors: boolean;
  sector_ids: number[];
  region_ids: number[];
  source_codes: string[];
  min_budget_mad: string;
  max_budget_mad: string;
  max_caution_mad: string;
  min_days_left: string;
  notify_on_new: boolean;
  notify_on_rectificatif: boolean;
  channels: Array<'telegram' | 'email'>;
}

function emptyAlertForm(profile?: UserProfile | null): AlertFormState {
  return {
    id: null,
    name: '',
    query_text: '',
    exclude_keywords_text: '',
    tender_kinds: ['ao', 'bdc'],
    use_profile_sectors: true,
    sector_ids: [],
    region_ids: profile?.region_ids ? [...profile.region_ids] : [],
    source_codes: profile?.source_codes ? [...profile.source_codes] : [],
    min_budget_mad: '',
    max_budget_mad: '',
    max_caution_mad: '',
    min_days_left: '1',
    notify_on_new: true,
    notify_on_rectificatif: true,
    channels: ['telegram', 'email'],
  };
}

function ruleToForm(rule: AlertRule): AlertFormState {
  const kinds = (rule.tender_kinds || ['ao', 'bdc']).filter(
    (k): k is 'ao' | 'bdc' | 'donor' => k === 'ao' || k === 'bdc' || k === 'donor',
  );
  const channels = (rule.channels || ['telegram', 'email']).filter(
    (ch): ch is 'telegram' | 'email' => ch === 'telegram' || ch === 'email',
  );
  return {
    id: rule.id,
    name: rule.name || '',
    query_text: rule.query_text || '',
    exclude_keywords_text: Array.isArray(rule.exclude_keywords) ? rule.exclude_keywords.join(', ') : '',
    tender_kinds: kinds.length > 0 ? kinds : ['ao', 'bdc'],
    use_profile_sectors: rule.use_profile_sectors !== false,
    sector_ids: Array.isArray(rule.sector_ids) ? [...rule.sector_ids] : [],
    region_ids: Array.isArray(rule.region_ids) ? [...rule.region_ids] : [],
    source_codes: Array.isArray(rule.source_codes) ? [...rule.source_codes] : [],
    min_budget_mad: rule.min_budget_mad != null ? String(rule.min_budget_mad) : '',
    max_budget_mad: rule.max_budget_mad != null ? String(rule.max_budget_mad) : '',
    max_caution_mad: rule.max_caution_mad != null ? String(rule.max_caution_mad) : '',
    min_days_left: rule.min_days_left != null ? String(rule.min_days_left) : '1',
    notify_on_new: rule.notify_on_new !== false,
    notify_on_rectificatif: rule.notify_on_rectificatif !== false,
    channels: channels.length > 0 ? channels : ['telegram', 'email'],
  };
}

function toNullableNumber(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function AlertsView({
  onNavigate,
  facets: initialFacets,
  profile,
}: {
  onNavigate: (v: ViewKey) => void;
  facets?: FacetsResponse | null;
  profile?: UserProfile | null;
}) {
  const [items, setItems] = useState<AlertRule[]>([]);
  const [facets, setFacets] = useState<FacetsResponse | null>(initialFacets ?? null);
  const [loading, setLoading] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  // Telegram bidirectional linking state
  const [tgStatus, setTgStatus] = useState<TelegramStatus | null>(null);
  const [tgLoading, setTgLoading] = useState(false);
  const [tgBusy, setTgBusy] = useState(false);
  const [pendingLink, setPendingLink] = useState<TelegramLinkTokenResponse | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Alert rule builder / editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<AlertFormState>(() => emptyAlertForm(profile));
  const [sectorQuery, setSectorQuery] = useState('');
  const [savingRule, setSavingRule] = useState(false);

  useEffect(() => {
    if (initialFacets) {
      setFacets(initialFacets);
      return;
    }
    fetchFacets()
      .then((res) => setFacets(res))
      .catch(() => {});
  }, [initialFacets]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setTgLoading(true);

    Promise.all([
      fetchAlerts(),
      fetchTelegramStatus().catch((err) => {
        if (err instanceof Error && err.message === 'AUTH_REQUIRED') throw err;
        return null;
      }),
    ])
      .then(([alertsList, tg]) => {
        if (cancelled) return;
        setNeedsAuth(false);
        setErrorMsg(null);
        setItems(alertsList);
        setTgStatus(tg);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof Error && err.message === 'AUTH_REQUIRED') {
          setNeedsAuth(true);
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Erreur lors du chargement des alertes');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setTgLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Poll Telegram status every 3s while user has an open linking token
  useEffect(() => {
    if (!pendingLink || tgStatus?.linked) return;
    const interval = window.setInterval(() => {
      fetchTelegramStatus()
        .then((next) => {
          setTgStatus(next);
          if (next.linked) {
            setPendingLink(null);
            setNoticeMsg('Compte Telegram lié avec succès. Vos alertes et commandes /normal sont actives.');
          }
        })
        .catch(() => {});
    }, 3000);
    return () => window.clearInterval(interval);
  }, [pendingLink, tgStatus?.linked]);

  const filteredSectors = useMemo(() => {
    if (!facets) return [];
    const groupsAndDomains = facets.sectors.filter((s) => s.kind === 'group' || s.kind === 'domaine');
    const q = sectorQuery.trim().toLowerCase();
    if (!q) return groupsAndDomains.slice(0, 32);
    return facets.sectors.filter((s) => s.name_fr.toLowerCase().includes(q)).slice(0, 36);
  }, [facets, sectorQuery]);

  async function handleStartTelegramLink() {
    setErrorMsg(null);
    setNoticeMsg(null);
    setTgBusy(true);
    try {
      const link = await createTelegramLinkToken();
      setPendingLink(link);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de préparer la liaison Telegram');
    } finally {
      setTgBusy(false);
    }
  }

  async function handleRefreshTelegramStatus() {
    setErrorMsg(null);
    setTgLoading(true);
    try {
      const next = await fetchTelegramStatus();
      setTgStatus(next);
      if (next.linked) {
        setPendingLink(null);
        setNoticeMsg('Compte Telegram vérifié et actif.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur de vérification Telegram');
    } finally {
      setTgLoading(false);
    }
  }

  async function handleSendTelegramTest() {
    setErrorMsg(null);
    setNoticeMsg(null);
    setTgBusy(true);
    try {
      await sendTelegramTest();
      setNoticeMsg('Message test envoyé sur votre Telegram.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Échec de l'envoi Telegram");
    } finally {
      setTgBusy(false);
    }
  }

  async function handleUnlinkTelegram() {
    setErrorMsg(null);
    setNoticeMsg(null);
    setTgBusy(true);
    try {
      await unlinkTelegram();
      setPendingLink(null);
      setTgStatus((prev) =>
        prev
          ? { ...prev, linked: false, username: null, linked_at: null }
          : { linked: false, username: null, linked_at: null, bot_configured: false, bot_username: null },
      );
      setNoticeMsg('Votre compte Telegram a été délié.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de délier Telegram');
    } finally {
      setTgBusy(false);
    }
  }

  async function handleCopyCommand(cmd: string) {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  function openNewRuleEditor() {
    setErrorMsg(null);
    setNoticeMsg(null);
    setForm(emptyAlertForm(profile));
    setSectorQuery('');
    setEditorOpen(true);
  }

  function openEditRuleEditor(rule: AlertRule) {
    setErrorMsg(null);
    setNoticeMsg(null);
    setForm(ruleToForm(rule));
    setSectorQuery('');
    setEditorOpen(true);
  }

  async function handleSaveRule(e: React.FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setErrorMsg("Donnez un nom d'au moins 2 caractères à votre alerte.");
      return;
    }
    if (form.tender_kinds.length === 0) {
      setErrorMsg("Sélectionnez au moins un type d'avis (Appels d'offres, BDC ou Bailleurs).");
      return;
    }
    if (form.channels.length === 0) {
      setErrorMsg('Sélectionnez au moins un canal de notification (Telegram ou E-mail).');
      return;
    }

    const minBudget = toNullableNumber(form.min_budget_mad);
    const maxBudget = toNullableNumber(form.max_budget_mad);
    if (minBudget !== null && maxBudget !== null && minBudget > maxBudget) {
      setErrorMsg("L'estimation minimum ne peut pas dépasser l'estimation maximum.");
      return;
    }

    setSavingRule(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    const excludeKeywords = form.exclude_keywords_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
    const minDaysRaw = Number(form.min_days_left);

    const payload = {
      name: form.name.trim(),
      query_text: form.query_text.trim() ? form.query_text.trim() : null,
      tender_kinds: form.tender_kinds,
      use_profile_sectors: form.use_profile_sectors,
      sector_ids: form.sector_ids,
      region_ids: form.region_ids,
      source_codes: form.source_codes,
      min_budget_mad: minBudget,
      max_budget_mad: maxBudget,
      max_caution_mad: toNullableNumber(form.max_caution_mad),
      min_days_left: Number.isFinite(minDaysRaw) && minDaysRaw >= 0 ? Math.min(60, Math.round(minDaysRaw)) : 1,
      notify_on_new: form.notify_on_new,
      notify_on_rectificatif: form.notify_on_rectificatif,
      exclude_keywords: excludeKeywords,
      channels: form.channels,
    };

    try {
      if (form.id !== null) {
        const res = await updateAlertRule(form.id, payload);
        setItems((prev) => prev.map((it) => (it.id === form.id ? res.item : it)));
        setNoticeMsg('Règle d’alerte mise à jour.');
      } else {
        const res = await createAlertRule(payload);
        setItems((prev) => [res.item, ...prev]);
        setNoticeMsg('Nouvelle règle d’alerte créée.');
      }
      setEditorOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Impossible d'enregistrer cette alerte");
    } finally {
      setSavingRule(false);
    }
  }

  async function handleToggleActive(rule: AlertRule) {
    const key = String(rule.id);
    setErrorMsg(null);
    setTogglingId(key);
    try {
      const res = await updateAlertRule(rule.id, { is_active: !rule.is_active });
      setItems((prev) => prev.map((it) => (it.id === rule.id ? res.item : it)));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de modifier le statut');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDeleteAlert(alertId: number | string) {
    const key = String(alertId);
    setErrorMsg(null);
    setDeletingId(key);
    try {
      await deleteAlertRule(alertId);
      setItems((prev) => prev.filter((item) => String(item.id) !== key));
      if (form.id === alertId) setEditorOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de supprimer cette alerte');
    } finally {
      setDeletingId(null);
    }
  }

  function toggleArrayValue<T extends string | number>(list: T[], val: T): T[] {
    return list.includes(val) ? list.filter((x) => x !== val) : [...list, val];
  }

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#F4F4F2]">
            Alertes temps réel &amp; Telegram
          </h1>
          <p className="text-[13px] text-[#8F9490]">
            Filtrez exactement les marchés et bons de commande reçus sur Telegram selon votre secteur, estimation et caution.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {!needsAuth && (
            <button
              type="button"
              onClick={openNewRuleEditor}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] text-[#0D0E0D] px-4 py-1.5 text-[13px] font-semibold hover:bg-[#FDE047] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Nouvelle alerte</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="rounded-lg bg-white/[0.04] border border-white/[0.1] text-[#F4F4F2] px-3.5 py-1.5 text-[13px] font-medium hover:bg-white/[0.08] transition-colors"
          >
            {needsAuth ? 'Se connecter' : 'Mon profil'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/25 px-4 py-3 text-[13px] text-red-300">
          {errorMsg}
        </div>
      )}

      {noticeMsg && (
        <div className="rounded-xl bg-[#1B3028] border border-[#2E5244] px-4 py-3 text-[13px] text-[#6EE7B7]">
          {noticeMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center text-[14px] text-[#8F9490]">
          Chargement de vos alertes et de votre connexion Telegram...
        </div>
      ) : needsAuth ? (
        <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[14px] text-[#8F9490]">
            Connectez-vous pour lier votre Telegram et paramétrer vos alertes par secteur, budget et caution provisoire.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="rounded-lg bg-[#FACC15] text-[#0D0E0D] px-4 py-2 text-[13px] font-semibold hover:bg-[#FDE047] transition-colors"
          >
            Se connecter / Créer un compte
          </button>
        </div>
      ) : (
        <>
          {/* 2-Way Telegram Connection Card */}
          <section className="rounded-[16px] bg-white/[0.04] border border-white/[0.1] p-5 flex flex-col gap-4 min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#1B3028] border border-[#2E5244] text-[#FACC15] flex items-center justify-center shrink-0">
                  <Send className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[15.5px] font-semibold text-[#F4F4F2]">
                      Liaison bidirectionnelle Telegram
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium border ${
                        tgStatus?.linked
                          ? 'bg-[#1B3028] text-[#6EE7B7] border-[#2E5244]'
                          : 'bg-white/[0.05] text-[#8F9490] border-white/[0.1]'
                      }`}
                    >
                      {tgLoading
                        ? 'Vérification...'
                        : tgStatus?.linked
                        ? `Connecté${tgStatus.username ? ` (@${tgStatus.username})` : ''}`
                        : 'Non lié'}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#8F9490] leading-relaxed">
                    Recevez vos alertes en direct toutes les 3h et agissez depuis Telegram :{' '}
                    <code className="text-[#F4F4F2]">/normal</code> (top marchés),{' '}
                    <code className="text-[#F4F4F2]">/profil</code>,{' '}
                    <code className="text-[#F4F4F2]">/pause</code> et bouton{' '}
                    <span className="text-[#F4F4F2]">🔖 Suivre ce marché</span> synchronisé avec Mes suivis.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {tgStatus?.linked ? (
                  <>
                    <button
                      type="button"
                      disabled={tgBusy}
                      onClick={handleSendTelegramTest}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B3028] border border-[#2E5244] px-3 py-1.5 text-[12.5px] font-medium text-[#F4F4F2] hover:border-[#FACC15]/50 disabled:opacity-50 transition-colors"
                    >
                      <Bell className="w-3.5 h-3.5 text-[#FACC15]" />
                      <span>Envoyer un test</span>
                    </button>
                    <button
                      type="button"
                      disabled={tgBusy}
                      onClick={handleUnlinkTelegram}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] border border-white/[0.1] px-3 py-1.5 text-[12.5px] font-medium text-[#8F9490] hover:text-red-300 hover:border-red-500/35 disabled:opacity-50 transition-colors"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>Délier</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={tgBusy}
                    onClick={handleStartTelegramLink}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] text-[#0D0E0D] px-3.5 py-1.5 text-[13px] font-semibold hover:bg-[#FDE047] disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{pendingLink ? 'Régénérer le lien' : 'Lier mon Telegram en 1 clic'}</span>
                  </button>
                )}
              </div>
            </div>

            {!tgStatus?.linked && pendingLink && (
              <div className="rounded-xl bg-[#0D0E0D]/70 border border-white/[0.12] p-4 flex flex-col gap-3">
                {!pendingLink.bot_configured && (
                  <p className="text-[12.5px] text-[#FACC15]">
                    Le jeton du bot Telegram serveur (TELEGRAM_BOT_TOKEN) n&apos;est pas encore configuré sur Cloudflare.
                    Dès qu&apos;il sera ajouté, utilisez le lien ou la commande ci-dessous :
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2.5">
                  {pendingLink.deep_link && (
                    <a
                      href={pendingLink.deep_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] text-[#0D0E0D] px-3.5 py-2 text-[13px] font-semibold hover:bg-[#FDE047] transition-colors"
                    >
                      <span>Ouvrir le bot sur Telegram</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyCommand(pendingLink.command)}
                    className="inline-flex items-center gap-2 rounded-lg bg-white/[0.05] border border-white/[0.12] px-3 py-2 text-[12.5px] font-mono text-[#F4F4F2] hover:border-white/25 transition-colors"
                  >
                    <span>{pendingLink.command}</span>
                    {copiedCmd ? (
                      <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-[#8F9490]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleRefreshTelegramStatus}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.04] border border-white/[0.1] px-3 py-2 text-[12.5px] text-[#8F9490] hover:text-[#F4F4F2] transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Vérifier</span>
                  </button>
                </div>
                <p className="text-[12px] text-[#8F9490]">
                  Cliquez sur « Démarrer / Start » dans Telegram ou envoyez la commande ci-dessus. Validation automatique (valide 15 min).
                </p>
              </div>
            )}
          </section>

          {/* Expandable Parameterized Rule Builder / Editor */}
          {editorOpen && (
            <form
              onSubmit={handleSaveRule}
              className="rounded-[16px] bg-white/[0.04] border border-[#FACC15]/35 p-5 flex flex-col gap-5 min-w-0"
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#FACC15]" />
                  <h2 className="text-[15.5px] font-semibold text-[#F4F4F2]">
                    {form.id !== null ? "Modifier l'alerte sur mesure" : 'Créer une alerte sur mesure'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  aria-label="Fermer"
                  className="p-1 rounded-lg text-[#8F9490] hover:text-[#F4F4F2] hover:bg-white/[0.06]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 text-[12.5px] text-[#8F9490]">
                  <span>Nom de l&apos;alerte *</span>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Ex: AO BTP Rabat-Casablanca <= 3M DH"
                    className="h-10 rounded-lg bg-white/[0.04] border border-white/[0.12] px-3 text-[13.5px] text-[#F4F4F2] placeholder:text-[#8F9490]/60 focus:outline-none focus:border-[#FACC15]/60"
                  />
                </label>

                <div className="flex flex-col gap-1.5 text-[12.5px] text-[#8F9490]">
                  <span>Types d&apos;opportunités</span>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'ao', label: "Appels d'offres (AO)" },
                        { id: 'bdc', label: 'Bons de commande (BDC)' },
                        { id: 'donor', label: 'Bailleurs internationaux' },
                      ] as const
                    ).map((opt) => {
                      const active = form.tender_kinds.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setForm((f) => ({ ...f, tender_kinds: toggleArrayValue(f.tender_kinds, opt.id) }))
                          }
                          className={`rounded-full px-3 py-1.5 text-[12px] font-medium border transition-colors ${
                            active
                              ? 'bg-[#1B3028] border-[#FACC15]/60 text-[#F4F4F2]'
                              : 'bg-white/[0.03] border-white/10 text-[#8F9490] hover:text-[#F4F4F2]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Financial & Deadline Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <label className="flex flex-col gap-1.5 text-[12.5px] text-[#8F9490]">
                  <span>Estimation min (DH)</span>
                  <input
                    type="number"
                    min={0}
                    step="1000"
                    value={form.min_budget_mad}
                    onChange={(e) => setForm((f) => ({ ...f, min_budget_mad: e.target.value }))}
                    placeholder="Ex: 200000"
                    className="h-10 rounded-lg bg-white/[0.04] border border-white/[0.12] px-3 text-[13px] text-[#F4F4F2] tabular-nums focus:outline-none focus:border-[#FACC15]/60"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-[12.5px] text-[#8F9490]">
                  <span>Estimation max (DH)</span>
                  <input
                    type="number"
                    min={0}
                    step="1000"
                    value={form.max_budget_mad}
                    onChange={(e) => setForm((f) => ({ ...f, max_budget_mad: e.target.value }))}
                    placeholder="Ex: 5000000"
                    className="h-10 rounded-lg bg-white/[0.04] border border-white/[0.12] px-3 text-[13px] text-[#F4F4F2] tabular-nums focus:outline-none focus:border-[#FACC15]/60"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-[12.5px] text-[#8F9490]">
                  <span>Caution provisoire max (DH)</span>
                  <input
                    type="number"
                    min={0}
                    step="500"
                    value={form.max_caution_mad}
                    onChange={(e) => setForm((f) => ({ ...f, max_caution_mad: e.target.value }))}
                    placeholder="Ex: 50000"
                    className="h-10 rounded-lg bg-white/[0.04] border border-white/[0.12] px-3 text-[13px] text-[#F4F4F2] tabular-nums focus:outline-none focus:border-[#FACC15]/60"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-[12.5px] text-[#8F9490]">
                  <span>Délai restant min (jours)</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={form.min_days_left}
                    onChange={(e) => setForm((f) => ({ ...f, min_days_left: e.target.value }))}
                    className="h-10 rounded-lg bg-white/[0.04] border border-white/[0.12] px-3 text-[13px] text-[#F4F4F2] tabular-nums focus:outline-none focus:border-[#FACC15]/60"
                  />
                </label>
              </div>

              {/* Include / Exclude Keywords */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5 text-[12.5px] text-[#8F9490]">
                  <span>Mots-clés ciblés (séparés par virgule = OU)</span>
                  <input
                    type="text"
                    value={form.query_text}
                    onChange={(e) => setForm((f) => ({ ...f, query_text: e.target.value }))}
                    placeholder="Ex: voirie, assainissement, éclairage public"
                    className="h-10 rounded-lg bg-white/[0.04] border border-white/[0.12] px-3 text-[13px] text-[#F4F4F2] focus:outline-none focus:border-[#FACC15]/60"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-[12.5px] text-[#8F9490]">
                  <span>Mots-clés à exclure (séparés par virgule)</span>
                  <input
                    type="text"
                    value={form.exclude_keywords_text}
                    onChange={(e) => setForm((f) => ({ ...f, exclude_keywords_text: e.target.value }))}
                    placeholder="Ex: gardiennage, nettoyage, restauration"
                    className="h-10 rounded-lg bg-white/[0.04] border border-white/[0.12] px-3 text-[13px] text-[#F4F4F2] focus:outline-none focus:border-[#FACC15]/60"
                  />
                </label>
              </div>

              {/* Sectors Picker */}
              <div className="flex flex-col gap-2.5 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-[13px] text-[#F4F4F2] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.use_profile_sectors}
                      onChange={(e) => setForm((f) => ({ ...f, use_profile_sectors: e.target.checked }))}
                      className="accent-[#FACC15] w-4 h-4"
                    />
                    <span>Hériter automatiquement des secteurs de mon profil entreprise</span>
                  </label>
                  <input
                    type="text"
                    value={sectorQuery}
                    onChange={(e) => setSectorQuery(e.target.value)}
                    placeholder="Filtrer secteurs / domaines..."
                    className="h-8 rounded-lg bg-white/[0.04] border border-white/[0.12] px-2.5 text-[12.5px] text-[#F4F4F2] focus:outline-none focus:border-[#FACC15]/60"
                  />
                </div>
                {facets && (
                  <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {filteredSectors.map((sec) => {
                      const active = form.sector_ids.includes(sec.id);
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, sector_ids: toggleArrayValue(f.sector_ids, sec.id) }))}
                          className={`rounded-full px-2.5 py-1 text-[11.5px] border transition-colors ${
                            active
                              ? 'bg-[#1B3028] border-[#FACC15]/60 text-[#F4F4F2]'
                              : 'bg-white/[0.03] border-white/10 text-[#8F9490] hover:text-[#F4F4F2]'
                          }`}
                        >
                          {sec.name_fr}
                        </button>
                      );
                    })}
                  </div>
                )}
                <p className="text-[11.5px] text-[#8F9490]">
                  {form.sector_ids.length > 0
                    ? `${form.sector_ids.length} secteur(s) spécifique(s) sélectionné(s) pour cette alerte.`
                    : form.use_profile_sectors
                    ? "Aucun secteur spécifique coché : utilisera les secteurs enregistrés sur votre profil."
                    : 'Tous secteurs confondus.'}
                </p>
              </div>

              {/* Regions & Portals */}
              {facets && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 border-t border-white/10 pt-4">
                  <div className="flex flex-col gap-2">
                    <span className="text-[12.5px] text-[#8F9490]">
                      Régions cibles ({form.region_ids.length || 'Toutes'})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {facets.regions.map((r) => {
                        const active = form.region_ids.includes(r.id);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setForm((f) => ({ ...f, region_ids: toggleArrayValue(f.region_ids, r.id) }))}
                            className={`rounded-full px-2.5 py-1 text-[11.5px] border transition-colors ${
                              active
                                ? 'bg-[#1B3028] border-[#FACC15]/60 text-[#F4F4F2]'
                                : 'bg-white/[0.03] border-white/10 text-[#8F9490] hover:text-[#F4F4F2]'
                            }`}
                          >
                            {r.name_fr}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="text-[12.5px] text-[#8F9490]">
                      Portails surveillés ({form.source_codes.length || 'Tous'})
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {facets.sources.map((s) => {
                        const active = form.source_codes.includes(s.code);
                        return (
                          <button
                            key={s.code}
                            type="button"
                            onClick={() =>
                              setForm((f) => ({ ...f, source_codes: toggleArrayValue(f.source_codes, s.code) }))
                            }
                            className={`rounded-full px-2.5 py-1 text-[11.5px] border transition-colors ${
                              active
                                ? 'bg-[#1B3028] border-[#FACC15]/60 text-[#F4F4F2]'
                                : 'bg-white/[0.03] border-white/10 text-[#8F9490] hover:text-[#F4F4F2]'
                            }`}
                          >
                            {s.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Events & Channels */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#F4F4F2]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.notify_on_new}
                      onChange={(e) => setForm((f) => ({ ...f, notify_on_new: e.target.checked }))}
                      className="accent-[#FACC15] w-4 h-4"
                    />
                    <span>Nouveaux marchés</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.notify_on_rectificatif}
                      onChange={(e) => setForm((f) => ({ ...f, notify_on_rectificatif: e.target.checked }))}
                      className="accent-[#FACC15] w-4 h-4"
                    />
                    <span>Rectificatifs &amp; reports</span>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: 'telegram', label: 'Telegram' },
                      { id: 'email', label: 'E-mail' },
                    ] as const
                  ).map((ch) => {
                    const active = form.channels.includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, channels: toggleArrayValue(f.channels, ch.id) }))}
                        className={`rounded-full px-3 py-1 text-[12px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#1B3028] border-[#FACC15]/60 text-[#F4F4F2]'
                            : 'bg-white/[0.03] border-white/10 text-[#8F9490] hover:text-[#F4F4F2]'
                        }`}
                      >
                        {ch.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="rounded-lg bg-white/[0.04] border border-white/10 px-4 py-2 text-[13px] text-[#8F9490] hover:text-[#F4F4F2]"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingRule}
                  className="rounded-lg bg-[#FACC15] text-[#0D0E0D] px-5 py-2 text-[13px] font-semibold hover:bg-[#FDE047] disabled:opacity-50"
                >
                  {savingRule ? 'Enregistrement...' : form.id !== null ? 'Enregistrer' : "Créer l'alerte"}
                </button>
              </div>
            </form>
          )}

          {/* Rules List */}
          {items.length === 0 ? (
            <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center flex flex-col items-center gap-3">
              <p className="text-[14px] text-[#8F9490]">
                Aucune règle d&apos;alerte configurée. Créez votre première alerte sur mesure pour recevoir uniquement les marchés qui comptent.
              </p>
              <button
                type="button"
                onClick={openNewRuleEditor}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] text-[#0D0E0D] px-4 py-2 text-[13px] font-semibold hover:bg-[#FDE047] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Créer une alerte</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((a) => {
                const key = String(a.id);
                const isDeleting = deletingId === key;
                const isToggling = togglingId === key;
                const sourceCodes = Array.isArray(a.source_codes) ? a.source_codes : [];
                const kinds = Array.isArray(a.tender_kinds) && a.tender_kinds.length > 0 ? a.tender_kinds : ['ao', 'bdc'];
                const isActive = a.is_active !== false;

                return (
                  <div
                    key={key}
                    className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] hover:border-white/[0.16] transition-colors p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0"
                  >
                    <div className="flex flex-col gap-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[15px] font-semibold text-[#F4F4F2]" dir="auto">
                          {a.name}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                            isActive
                              ? 'bg-[#1B3028] text-[#6EE7B7] border border-[#2E5244]'
                              : 'bg-white/[0.06] text-[#8F9490] border border-white/[0.09]'
                          }`}
                        >
                          {isActive ? 'Active' : 'En pause'}
                        </span>
                        {a.last_triggered_at && (
                          <span className="text-[11.5px] text-[#8F9490]">
                            Dernier envoi : {formatShortDate(a.last_triggered_at)}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                        <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[#F4F4F2]">
                          {kinds.map((k) => k.toUpperCase()).join(' + ')}
                        </span>
                        <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[#8F9490]">
                          Canaux : {Array.isArray(a.channels) && a.channels.length > 0 ? a.channels.join(', ') : 'email'}
                        </span>
                        {(a.min_budget_mad != null || a.max_budget_mad != null) && (
                          <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[#F4F4F2] tabular-nums">
                            Est. {a.min_budget_mad != null ? `≥ ${formatMad(a.min_budget_mad)}` : ''}
                            {a.min_budget_mad != null && a.max_budget_mad != null ? ' · ' : ''}
                            {a.max_budget_mad != null ? `≤ ${formatMad(a.max_budget_mad)}` : ''}
                          </span>
                        )}
                        {a.max_caution_mad != null && (
                          <span className="rounded-md bg-[#1B3028]/70 border border-[#2E5244] px-2 py-0.5 text-[#6EE7B7] tabular-nums">
                            Caution ≤ {formatMad(a.max_caution_mad)}
                          </span>
                        )}
                        <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[#8F9490] tabular-nums">
                          Délai ≥ J+{a.min_days_left ?? 1}
                        </span>
                        {a.notify_on_rectificatif !== false && (
                          <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[#8F9490]">
                            + Rectificatifs
                          </span>
                        )}
                        {a.query_text && (
                          <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[#FACC15]">
                            « {a.query_text} »
                          </span>
                        )}
                        {sourceCodes.length > 0 && (
                          <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[#8F9490]">
                            {sourceCodes.join(', ')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                      <button
                        type="button"
                        disabled={isToggling}
                        onClick={() => handleToggleActive(a)}
                        aria-label={isActive ? 'Mettre en pause' : 'Activer'}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] border border-white/[0.09] px-2.5 py-1.5 text-[12.5px] font-medium text-[#8F9490] hover:text-[#F4F4F2] hover:border-white/25 transition-colors disabled:opacity-50"
                      >
                        {isActive ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 text-[#6EE7B7]" />}
                        <span>{isActive ? 'Pause' : 'Activer'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditRuleEditor(a)}
                        aria-label="Modifier cette alerte"
                        className="inline-flex items-center gap-1 rounded-lg bg-white/[0.04] border border-white/[0.09] px-2.5 py-1.5 text-[12.5px] font-medium text-[#8F9490] hover:text-[#FACC15] hover:border-[#FACC15]/35 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Modifier</span>
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => handleDeleteAlert(a.id)}
                        aria-label="Supprimer cette alerte"
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-white/[0.04] border border-white/[0.09] px-2.5 py-1.5 text-[12.5px] font-medium text-[#8F9490] hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-300 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{isDeleting ? '...' : 'Supprimer'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function PrivacyPage({
  mode,
  onNavigate,
  onAccountDeleted,
}: {
  mode: 'privacy' | 'delete';
  onNavigate: (v: ViewKey) => void;
  onAccountDeleted?: () => void;
}) {
  const [deleted, setDeleted] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleDelete() {
    setDeleting(true);
    setErrorMsg(null);
    try {
      await deleteAccountData();
      await signOutNeonAuth();
      localStorage.removeItem('marchia_token');
      onAccountDeleted?.();
      setDeleted(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Impossible de supprimer vos données. Vérifiez que vous êtes bien connecté(e).'
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0D0E0D] text-[#F4F4F2] px-4 py-10 max-w-3xl mx-auto flex flex-col gap-6">
      <button type="button" onClick={() => onNavigate('home')} className="text-[13px] font-medium text-[#FACC15] hover:underline w-fit">
        ← Retour à l&apos;accueil
      </button>
      {mode === 'privacy' ? (
        <article className="rounded-2xl bg-white/[0.04] border border-white/[0.09] p-6 lg:p-8 flex flex-col gap-4">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#F4F4F2]">Politique de confidentialité — Loi n° 09-08</h1>
          <p className="text-[14px] leading-relaxed text-[#8F9490]">
            Conformément à la loi marocaine n° 09-08 relative à la protection des personnes physiques à l&apos;égard du traitement des données à caractère personnel, Marchia collecte uniquement les données strictement nécessaires à la personnalisation de vos filtres sectoriels et à l&apos;envoi d&apos;alertes.
          </p>
          <p className="text-[14px] leading-relaxed text-[#8F9490]">
            Vous pouvez exercer vos droits d&apos;accès, de rectification et d&apos;effacement à tout moment depuis la page de suppression de compte en libre-service.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('delete-account')}
              className="rounded-lg bg-red-500/10 border border-red-500/25 px-3.5 py-2 text-[13px] font-medium text-[#F87171] hover:bg-red-500/20 transition-colors"
            >
              Supprimer mon compte (/suppression-compte)
            </button>
          </div>
        </article>
      ) : (
        <article className="rounded-2xl bg-white/[0.04] border border-white/[0.09] p-6 lg:p-8 flex flex-col gap-4">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#F4F4F2]">Suppression de compte (/suppression-compte)</h1>
          <p className="text-[14px] leading-relaxed text-[#8F9490]">
            En application de la Loi n° 09-08, vous pouvez supprimer immédiatement votre profil, vos suivis, vos règles d&apos;alerte et votre historique de conversations IA.
          </p>
          {errorMsg && (
            <p className="rounded-lg bg-red-500/10 border border-red-500/25 text-red-300 p-3 text-[13px]">
              {errorMsg}
            </p>
          )}
          {deleted ? (
            <p className="rounded-lg bg-[#1B3028] border border-[#2E5244] text-[#6EE7B7] p-3 text-[14px] font-medium">
              Toutes vos données personnelles ont été supprimées.
            </p>
          ) : (
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="w-fit rounded-lg bg-[#DC2626] text-[#F4F4F2] px-4 py-2.5 text-[14px] font-medium hover:bg-[#EF4444] disabled:opacity-55 transition-colors"
            >
              {deleting ? 'Suppression en cours...' : 'Supprimer définitivement mes données'}
            </button>
          )}
        </article>
      )}
    </div>
  );
}
