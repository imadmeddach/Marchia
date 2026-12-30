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
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold">
            Résultats, PV &amp; Attributions
          </h1>
          <p className="text-[13px] text-[#71717A]">
            Historique des marchés attribués, montants retenus et extraits de PV.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        {items.length === 0 ? (
          <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center text-[14px] text-[#71717A]">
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
                className="rounded-[14px] bg-white border border-[#ECEEF2] p-5 flex flex-col gap-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#71717A]">
                  <span className="rounded-full bg-[#F4F5F7] px-2.5 py-0.5 font-medium text-[#18181B]">
                    {String(item.source_name || '')}
                  </span>
                  <div className="flex items-center gap-3 tabular-nums" dir="ltr">
                    {item.reference ? <span>{String(item.reference)}</span> : null}
                    {item.source_url ? (
                      <a
                        href={String(item.source_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#1A4B84] hover:underline font-medium"
                      >
                        Source ↗
                      </a>
                    ) : null}
                  </div>
                </div>
                <h2 className="text-[15px] font-semibold text-[#18181B]" dir="auto">
                  {String(item.title || '')}
                </h2>
                {shownOffers.length > 0 ? (
                  <div className="flex flex-col gap-1.5 pt-1 border-t border-[#ECEEF2]">
                    {shownOffers.map((of, i) => (
                      <div key={i} className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                        <span className="font-medium text-[#047857]">
                          {of.is_winner ? 'Attributaire : ' : 'Offre : '}
                          <span className="text-[#18181B]">{of.bidder_name || 'Non précisé'}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-[#18181B]" dir="ltr">
                          {of.amount ? formatMad(of.amount) : formatMad(item.estimation_mad as number)}
                          {of.award_date ? ` · ${formatShortDate(of.award_date)}` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <span className="text-[13px] text-[#52525B] tabular-nums" dir="ltr">
                    Estimation / Montant : {formatMad(item.estimation_mad as number)}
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
  { value: 'to_study', label: 'À étudier', badgeClass: 'bg-[#EFF4FA] text-[#1A4B84]' },
  { value: 'preparing', label: 'En préparation', badgeClass: 'bg-[#FEF3C7] text-[#92400E]' },
  { value: 'submitted', label: 'Déposé', badgeClass: 'bg-[#EEF2FF] text-[#3730A3]' },
  { value: 'awarded', label: 'Attribué', badgeClass: 'bg-[#ECFDF5] text-[#047857]' },
  { value: 'archived', label: 'Archivé', badgeClass: 'bg-[#F4F5F7] text-[#52525B]' },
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
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold">
            Mes suivis
          </h1>
          <p className="text-[13px] text-[#71717A]">
            Pilotez l&apos;avancement de vos dossiers d&apos;appels d&apos;offres.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => onNavigate('ao')} className="text-[13px] font-medium text-[#1A4B84] hover:underline">
            Parcourir les marchés
          </button>
        </div>
      </div>

      {!needsAuth && items.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border whitespace-nowrap shrink-0 ${
              stageFilter === 'all'
                ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                : 'bg-white border-[#ECEEF2] text-[#52525B]'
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
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border whitespace-nowrap shrink-0 ${
                  stageFilter === opt.value
                    ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                    : 'bg-white border-[#ECEEF2] text-[#52525B]'
                }`}
              >
                {opt.label} ({count})
              </button>
            );
          })}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-[13px] text-[#B91C1C]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center text-[14px] text-[#71717A]">
          Chargement de vos suivis...
        </div>
      ) : needsAuth ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[14px] text-[#52525B]">
            Connectez-vous pour synchroniser et retrouver vos appels d&apos;offres suivis sur tous vos appareils.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="rounded-lg bg-[#1A4B84] text-white px-4 py-2 text-[13px] font-medium hover:bg-[#143A66]"
          >
            Se connecter / Créer un compte
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center text-[14px] text-[#71717A]">
          Aucun marché suivi pour l&apos;instant. Cliquez sur « Suivre » depuis une fiche pour l&apos;ajouter ici.
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center text-[14px] text-[#71717A]">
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
                className="rounded-[14px] bg-white border border-[#ECEEF2] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#71717A]">
                    <span className="rounded-full bg-[#F4F5F7] px-2.5 py-0.5 font-medium text-[#18181B]">
                      {String(s.source_name || '')}
                    </span>
                    {s.reference ? (
                      <span className="tabular-nums" dir="ltr">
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

                  <h2 className="text-[15px] font-semibold text-[#18181B]" dir="auto">
                    {String(s.title || '')}
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-[#52525B]">
                    {s.buyer_name ? <span dir="auto">{String(s.buyer_name)}</span> : null}
                    {s.estimation_mad ? (
                      <span className="font-medium text-[#18181B] tabular-nums" dir="ltr">
                        Est. {formatMad(s.estimation_mad as number)}
                      </span>
                    ) : null}
                    {s.source_url ? (
                      <a
                        href={String(s.source_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#1A4B84] hover:underline font-medium"
                      >
                        Source ↗
                      </a>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <select
                    aria-label="Étape du pipeline"
                    value={currentStage}
                    disabled={isBusy}
                    onChange={(e) => handleStageChange(tenderId, e.target.value as SavedStage)}
                    className="rounded-lg bg-white border border-[#ECEEF2] px-3 py-1.5 text-[13px] font-medium text-[#18181B] focus:border-[#1A4B84] focus:outline-none disabled:opacity-50"
                  >
                    {STAGE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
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
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-3 py-1.5 text-[13px] font-medium text-[#71717A] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors disabled:opacity-50"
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
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold">
            Alertes temps réel
          </h1>
          <p className="text-[13px] text-[#71717A]">Règles configurées via votre profil d&apos;entreprise ou vos fiches.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="rounded-lg bg-[#1A4B84] text-white px-4 py-1.5 text-[13px] font-medium"
          >
            {needsAuth ? 'Se connecter' : 'Modifier mon profil'}
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-[13px] text-[#B91C1C]">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center text-[14px] text-[#71717A]">
          Chargement de vos alertes...
        </div>
      ) : needsAuth ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[14px] text-[#52525B]">
            Connectez-vous pour gérer vos règles d&apos;alerte (E-mail, WhatsApp, Telegram) par secteur, région et portail.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="rounded-lg bg-[#1A4B84] text-white px-4 py-2 text-[13px] font-medium hover:bg-[#143A66]"
          >
            Se connecter / Créer un compte
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center text-[14px] text-[#71717A]">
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
                className="rounded-[14px] bg-white border border-[#ECEEF2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[15px] font-semibold text-[#18181B]" dir="auto">
                      {String(a.name || '')}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                        isActive
                          ? 'bg-[#ECFDF5] text-[#047857]'
                          : 'bg-[#F4F5F7] text-[#52525B]'
                      }`}
                    >
                      {isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#71717A]">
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
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-3 py-1.5 text-[13px] font-medium text-[#71717A] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors disabled:opacity-50 shrink-0 self-start sm:self-center"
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
    <div className="min-h-screen bg-[#FCFCFD] px-4 py-10 max-w-3xl mx-auto flex flex-col gap-6">
      <button type="button" onClick={() => onNavigate('home')} className="text-[13px] font-medium text-[#1A4B84] w-fit">
        ← Retour à l&apos;accueil
      </button>
      {mode === 'privacy' ? (
        <article className="rounded-2xl bg-white border border-[#ECEEF2] p-6 lg:p-8 flex flex-col gap-4">
          <h1 className="text-[22px] font-semibold">Politique de confidentialité — Loi n° 09-08</h1>
          <p className="text-[14px] leading-relaxed text-[#52525B]">
            Conformément à la loi marocaine n° 09-08 relative à la protection des personnes physiques à l&apos;égard du traitement des données à caractère personnel, Marchia collecte uniquement les données strictement nécessaires à la personnalisation de vos filtres sectoriels et à l&apos;envoi d&apos;alertes.
          </p>
          <p className="text-[14px] leading-relaxed text-[#52525B]">
            Vous pouvez exercer vos droits d&apos;accès, de rectification et d&apos;effacement à tout moment depuis la page de suppression de compte en libre-service.
          </p>
        </article>
      ) : (
        <article className="rounded-2xl bg-white border border-[#ECEEF2] p-6 lg:p-8 flex flex-col gap-4">
          <h1 className="text-[22px] font-semibold">Suppression de compte (/suppression-compte)</h1>
          <p className="text-[14px] leading-relaxed text-[#52525B]">
            En application de la Loi n° 09-08, vous pouvez supprimer immédiatement votre profil, vos suivis, vos règles d&apos;alerte et votre historique de conversations IA.
          </p>
          {deleted ? (
            <p className="rounded-lg bg-[#ECFDF5] text-[#047857] p-3 text-[14px] font-medium">
              Toutes vos données personnelles ont été supprimées.
            </p>
          ) : (
            <button
              type="button"
              onClick={handleDelete}
              className="w-fit rounded-lg bg-[#DC2626] text-white px-4 py-2.5 text-[14px] font-medium hover:opacity-90"
            >
              Supprimer définitivement mes données
            </button>
          )}
        </article>
      )}
    </div>
  );
}
