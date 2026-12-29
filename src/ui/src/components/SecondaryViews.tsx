import { useEffect, useState } from 'react';
import {
  deleteAccountData,
  fetchAlerts,
  fetchResults,
  fetchSaved,
  formatMad,
  formatShortDate,
} from '../api';
import type { FacetSource, Lang, ViewKey } from '../types';

export function SourcesView({ sources }: { sources: FacetSource[] }) {
  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-[22px] font-semibold">Portails & Sources agrégées</h1>
        <p className="text-[13px] text-[#71717A]">
          Synchronisation horaire avec déduplication multi-portails via tender_sources.
        </p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sources.map((s) => (
          <article key={s.code} className="rounded-[14px] bg-white border border-[#ECEEF2] p-5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#F4F5F7] px-2.5 py-0.5 text-[12px] font-medium">{s.tier}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                  s.overlap_mode === 'exclusive'
                    ? 'bg-[#EEF2FF] text-[#3730A3]'
                    : 'bg-[#ECFDF5] text-[#047857]'
                }`}
              >
                {s.overlap_mode}
              </span>
            </div>
            <h2 className="text-[15px] font-semibold">{s.name}</h2>
            <div className="flex items-center justify-between text-[13px] text-[#71717A] tabular-nums pt-1">
              <span>{s.tender_count} marchés</span>
              <a href={s.base_url} target="_blank" rel="noreferrer" className="text-[#1A4B84] hover:underline">
                Ouvrir ↗
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function ResultsView() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  useEffect(() => {
    fetchResults().then((r) => setItems(r.items)).catch(() => {});
  }, []);

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-[22px] font-semibold">Résultats, PV & Attributions</h1>
        <p className="text-[13px] text-[#71717A]">
          Historique des marchés attribués, montants retenus et extraits de PV.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        {items.length === 0 ? (
          <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center text-[14px] text-[#71717A]">
            Les PV et résultats d'attribution apparaîtront ici dès la synchronisation des résultats.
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

export function SavedView({ onNavigate }: { onNavigate: (v: ViewKey) => void }) {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [needsAuth, setNeedsAuth] = useState(false);
  useEffect(() => {
    fetchSaved()
      .then((res) => {
        setNeedsAuth(false);
        setItems(res);
      })
      .catch(() => setNeedsAuth(true));
  }, []);

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-[22px] font-semibold">Mes suivis</h1>
        <button type="button" onClick={() => onNavigate('ao')} className="text-[13px] font-medium text-[#1A4B84]">
          Parcourir les marchés
        </button>
      </div>
      {needsAuth ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[14px] text-[#52525B]">
            Connectez-vous pour synchroniser et retrouver vos appels d'offres suivis sur tous vos appareils.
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
          Aucun marché suivi pour l'instant. Cliquez sur « Suivre » depuis une fiche pour l'ajouter ici.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((s) => (
            <div key={String(s.id)} className="rounded-[14px] bg-white border border-[#ECEEF2] p-5 flex justify-between gap-4">
              <div>
                <span className="text-[12px] text-[#71717A]">{String(s.reference || '')} · {String(s.source_name || '')}</span>
                <h2 className="text-[15px] font-semibold mt-1">{String(s.title || '')}</h2>
              </div>
              <span className="text-[12px] text-[#71717A] whitespace-nowrap">{formatShortDate(s.deadline_at as string)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AlertsView({ onNavigate }: { onNavigate: (v: ViewKey) => void }) {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [needsAuth, setNeedsAuth] = useState(false);
  useEffect(() => {
    fetchAlerts()
      .then((res) => {
        setNeedsAuth(false);
        setItems(res);
      })
      .catch(() => setNeedsAuth(true));
  }, []);

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 max-w-6xl w-full mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-semibold">Alertes temps réel</h1>
          <p className="text-[13px] text-[#71717A]">Règles configurées via votre profil d'entreprise ou vos fiches.</p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('auth')}
          className="rounded-lg bg-[#1A4B84] text-white px-4 py-2 text-[13px] font-medium"
        >
          {needsAuth ? 'Se connecter' : 'Modifier mon profil'}
        </button>
      </div>
      {needsAuth ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-center flex flex-col items-center gap-3">
          <p className="text-[14px] text-[#52525B]">
            Connectez-vous pour gérer vos règles d'alerte (E-mail, WhatsApp, Telegram) par secteur, région et portail.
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
          Aucune règle d'alerte configurée. Complétez votre onboarding pour créer votre première alerte.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((a) => (
            <div key={String(a.id)} className="rounded-[14px] bg-white border border-[#ECEEF2] p-5 flex justify-between items-center">
              <div>
                <h2 className="text-[15px] font-semibold">{String(a.name || '')}</h2>
                <p className="text-[13px] text-[#71717A]">Canaux : {Array.isArray(a.channels) ? a.channels.join(', ') : 'email'}</p>
              </div>
              <span className="rounded-full bg-[#ECFDF5] text-[#047857] px-3 py-1 text-[12px] font-medium">Active</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PrivacyPage({ mode, lang, onNavigate }: { mode: 'privacy' | 'delete'; lang: Lang; onNavigate: (v: ViewKey) => void }) {
  const [deleted, setDeleted] = useState(false);

  async function handleDelete() {
    await deleteAccountData();
    localStorage.removeItem('marchia_token');
    setDeleted(true);
  }

  return (
    <div className="min-h-screen bg-[#FCFCFD] px-4 py-10 max-w-3xl mx-auto flex flex-col gap-6">
      <button type="button" onClick={() => onNavigate('home')} className="text-[13px] font-medium text-[#1A4B84] w-fit">
        ← {lang === 'ar' ? 'العودة' : "Retour à l'accueil"}
      </button>
      {mode === 'privacy' ? (
        <article className="rounded-2xl bg-white border border-[#ECEEF2] p-6 lg:p-8 flex flex-col gap-4">
          <h1 className="text-[22px] font-semibold">Politique de confidentialité — Loi n° 09-08</h1>
          <p className="text-[14px] leading-relaxed text-[#52525B]">
            Conformément à la loi marocaine n° 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel, Marchia collecte uniquement les données strictement nécessaires à la personnalisation de vos filtres sectoriels et à l'envoi d'alertes.
          </p>
          <p className="text-[14px] leading-relaxed text-[#52525B]">
            Vous pouvez exercer vos droits d'accès, de rectification et d'effacement à tout moment depuis la page de suppression de compte en libre-service.
          </p>
        </article>
      ) : (
        <article className="rounded-2xl bg-white border border-[#ECEEF2] p-6 lg:p-8 flex flex-col gap-4">
          <h1 className="text-[22px] font-semibold">Suppression de compte (/suppression-compte)</h1>
          <p className="text-[14px] leading-relaxed text-[#52525B]">
            En application de la Loi n° 09-08, vous pouvez supprimer immédiatement votre profil, vos suivis, vos règles d'alerte et votre historique de conversations IA.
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
