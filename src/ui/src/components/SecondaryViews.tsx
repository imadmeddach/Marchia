import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  deleteAccountData,
  deleteAlertRule,
  fetchAlerts,
  fetchResults,
  fetchSaved,
  formatMad,
  formatShortDate,
  removeSavedItem,
  updateSavedItem,
  type SavedStage,
} from '../api';
import type { ViewKey } from '../types';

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

export function AlertsView({
  onNavigate,
}: {
  onNavigate: (v: ViewKey) => void;
}) {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [loading, setLoading] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    fetchAlerts()
      .then((res) => {
        setNeedsAuth(false);
        setErrorMsg(null);
        setItems(res);
      })
      .catch((err) => {
        if (err instanceof Error && err.message === 'AUTH_REQUIRED') {
          setNeedsAuth(true);
        } else {
          setErrorMsg(err instanceof Error ? err.message : 'Erreur lors du chargement des alertes');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleDeleteAlert(alertId: number | string) {
    const key = String(alertId);
    setErrorMsg(null);
    setDeletingId(key);
    try {
      await deleteAlertRule(alertId);
      setItems((prev) => prev.filter((item) => String(item.id) !== key));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Impossible de supprimer cette alerte');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#F4F4F2]">
            Alertes temps réel
          </h1>
          <p className="text-[13px] text-[#8F9490]">Règles configurées via votre profil d&apos;entreprise ou vos fiches.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="rounded-lg bg-[#FACC15] text-[#0D0E0D] px-4 py-1.5 text-[13px] font-semibold hover:bg-[#FDE047] transition-colors"
          >
            {needsAuth ? 'Se connecter' : 'Modifier mon profil'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/25 px-4 py-3 text-[13px] text-red-300">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center text-[14px] text-[#8F9490]">
          Chargement de vos alertes...
        </div>
      ) : needsAuth ? (
        <div className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[14px] text-[#8F9490]">
            Connectez-vous pour gérer vos règles d&apos;alerte (E-mail, WhatsApp, Telegram) par secteur, région et portail.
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
          Aucune règle d&apos;alerte configurée. Complétez votre onboarding pour créer votre première alerte.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((a) => {
            const key = String(a.id);
            const isDeleting = deletingId === key;
            const sourceCodes = Array.isArray(a.source_codes) ? (a.source_codes as string[]) : [];
            const isActive = a.is_active !== false;

            return (
              <div
                key={key}
                className="rounded-[14px] bg-white/[0.04] border border-white/[0.09] hover:border-white/[0.16] transition-colors p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[15px] font-semibold text-[#F4F4F2]" dir="auto">
                      {String(a.name || '')}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                        isActive
                          ? 'bg-[#1B3028] text-[#6EE7B7] border border-[#2E5244]'
                          : 'bg-white/[0.06] text-[#8F9490] border border-white/[0.09]'
                      }`}
                    >
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#8F9490]">
                    Canaux : {Array.isArray(a.channels) && a.channels.length > 0 ? a.channels.join(', ') : 'email'}
                    {a.query_text ? ` · Mot-clé : « ${String(a.query_text)} »` : ''}
                    {sourceCodes.length > 0 ? ` · Sources : ${sourceCodes.join(', ')}` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => handleDeleteAlert(a.id as number | string)}
                  aria-label="Supprimer cette alerte"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.04] border border-white/[0.09] px-3 py-1.5 text-[13px] font-medium text-[#8F9490] hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-300 transition-colors disabled:opacity-50 shrink-0 self-start sm:self-center"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isDeleting ? 'Suppression...' : 'Supprimer'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PrivacyPage({ mode, onNavigate }: { mode: 'privacy' | 'delete'; onNavigate: (v: ViewKey) => void }) {
  const [deleted, setDeleted] = useState(false);

  async function handleDelete() {
    await deleteAccountData();
    localStorage.removeItem('marchia_token');
    setDeleted(true);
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
        </article>
      ) : (
        <article className="rounded-2xl bg-white/[0.04] border border-white/[0.09] p-6 lg:p-8 flex flex-col gap-4">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#F4F4F2]">Suppression de compte (/suppression-compte)</h1>
          <p className="text-[14px] leading-relaxed text-[#8F9490]">
            En application de la Loi n° 09-08, vous pouvez supprimer immédiatement votre profil, vos suivis, vos règles d&apos;alerte et votre historique de conversations IA.
          </p>
          {deleted ? (
            <p className="rounded-lg bg-[#1B3028] border border-[#2E5244] text-[#6EE7B7] p-3 text-[14px] font-medium">
              Toutes vos données personnelles ont été supprimées.
            </p>
          ) : (
            <button
              type="button"
              onClick={handleDelete}
              className="w-fit rounded-lg bg-[#DC2626] text-[#F4F4F2] px-4 py-2.5 text-[14px] font-medium hover:bg-[#EF4444] transition-colors"
            >
              Supprimer définitivement mes données
            </button>
          )}
        </article>
      )}
    </div>
  );
}
