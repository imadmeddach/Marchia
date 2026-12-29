import {
  ArrowRight,
  ExternalLink,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  daysCountdown,
  fetchAiPreferences,
  formatMad,
  formatShortDate,
  runNormalScan,
  saveAiPreferences,
} from '../api';
import type { AiPreferences, FacetsResponse, Lang, NormalScanResponse, ViewKey } from '../types';

interface NormalScanViewProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  onNavigate: (view: ViewKey) => void;
  onOpenInFeed: (q: string) => void;
}

export function NormalScanView({ lang, onToggleLang, onNavigate, onOpenInFeed }: NormalScanViewProps) {
  const [data, setData] = useState<NormalScanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function triggerScan() {
    setLoading(true);
    setError(null);
    try {
      const res = await runNormalScan(lang);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Impossible de lancer le scan Normal');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void triggerScan();
  }, [lang]);

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 md:pb-9 flex flex-col gap-6 max-w-[1280px] w-full mx-auto min-w-0">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1A4B84] text-white flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-[22px] font-semibold tracking-tight text-[#18181B]">
              {lang === 'ar' ? 'مسح Normal · أولويات الشهر' : 'Normal · Scan IA mensuel par priorité'}
            </h1>
            <p className="text-[13px] text-[#71717A]">
              {lang === 'ar'
                ? 'تحليل ذكي لجميع طلبات العروض وسندات الطلب المفتوحة خلال هذا الشهر حسب ملفك وإعداداتك.'
                : 'Analyse automatique des AO et BDC ouverts ce mois-ci, classés par compatibilité avec votre profil et vos paramètres IA.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] p-1 gap-1">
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
          <button
            type="button"
            onClick={() => onNavigate('ai-settings')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-3.5 py-2 text-[13px] font-medium hover:bg-[#F8F9FB]"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#1A4B84]" />
            <span>{lang === 'ar' ? 'إعدادات الذكاء' : 'Paramètres IA'}</span>
          </button>
          <button
            type="button"
            onClick={triggerScan}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A4B84] text-white px-4 py-2 text-[13px] font-medium hover:bg-[#143A66] disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{lang === 'ar' ? 'تحديث المسح' : 'Relancer Normal'}</span>
          </button>
        </div>
      </header>

      {error ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-6 flex flex-col gap-3">
          <p className="text-[14px] text-[#B91C1C] font-medium">{error}</p>
          <p className="text-[13px] text-[#52525B]">
            Assurez-vous d&apos;avoir configuré votre profil entreprise et vos secteurs pour obtenir un classement personnalisé.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="self-start rounded-lg bg-[#1A4B84] text-white px-4 py-2 text-[13px] font-medium"
          >
            Configurer mon compte
          </button>
        </div>
      ) : loading ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-10 text-center text-[14px] text-[#71717A]">
          Analyse IA des AO et BDC du mois en cours...
        </div>
      ) : data ? (
        <>
          <section className="rounded-[16px] bg-slate-900 text-white p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[12px] font-medium text-sky-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Synthèse Normal · Horizon {data.horizon_days} jours</span>
              </span>
              <div className="flex flex-wrap items-center gap-4 text-[13px] text-slate-300 tabular-nums" dir="ltr">
                <span>{data.total_scanned} analysés</span>
                <span>{data.ao_count} AO</span>
                <span>{data.bdc_count} BDC</span>
              </div>
            </div>
            <p className="text-[15px] leading-relaxed text-slate-100">{data.summary}</p>
          </section>

          {data.items.length === 0 ? (
            <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 flex flex-col items-center text-center gap-3">
              <p className="text-[14px] text-[#52525B]">
                Aucune opportunité active trouvée dans cette fenêtre avec vos filtres actuels.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('ai-settings')}
                className="rounded-lg bg-[#1A4B84] text-white px-4 py-2 text-[13px] font-medium"
              >
                Ajuster mes paramètres IA
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {data.items.map((item, idx) => {
                const countdown = daysCountdown(item.deadline_at);
                const tierColor =
                  item.priority_tier === 'Haute'
                    ? 'bg-[#ECFDF5] text-[#047857]'
                    : item.priority_tier === 'Moyenne'
                    ? 'bg-[#EFF4FA] text-[#1A4B84]'
                    : 'bg-[#F4F5F7] text-[#52525B]';
                return (
                  <article
                    key={item.id}
                    className="rounded-[14px] bg-white border border-[#ECEEF2] p-4 lg:p-5 flex flex-col gap-3 hover:border-[#D4D8E0]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-900 text-white px-2 py-0.5 text-[12px] font-semibold tabular-nums" dir="ltr">
                          #{idx + 1} · {item.priority_score}/100
                        </span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${tierColor}`}>
                          Priorité {item.priority_tier}
                        </span>
                        <span className="rounded-full bg-[#F4F5F7] text-[#18181B] px-2.5 py-0.5 text-[12px] font-medium uppercase">
                          {item.tender_kind}
                        </span>
                        <span className="rounded-full bg-[#EEF2FF] text-[#3730A3] px-2.5 py-0.5 text-[12px] font-medium">
                          {item.primary_source_name}
                        </span>
                        {item.reference && (
                          <span className="text-[12px] text-[#71717A] tabular-nums" dir="ltr">
                            {item.reference}
                          </span>
                        )}
                      </div>
                      <span className="text-[12px] text-[#71717A] tabular-nums" dir="ltr">
                        {countdown ? `${countdown} · ` : ''}
                        {formatShortDate(item.deadline_at)}
                      </span>
                    </div>

                    <h2 className="text-[15px] font-semibold text-[#18181B] leading-snug" dir="auto">
                      {item.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.match_reasons.map((reason) => (
                        <span
                          key={reason}
                          className="rounded-md bg-[#F8F9FB] border border-[#ECEEF2] px-2 py-0.5 text-[12px] text-[#52525B]"
                        >
                          {reason}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ECEEF2]">
                      <div className="flex items-center gap-4 text-[13px] tabular-nums" dir="ltr">
                        <span>
                          Est.: <strong>{formatMad(item.estimation_mad, item.currency)}</strong>
                        </span>
                        <span>
                          Caution: <strong>{formatMad(item.caution_mad, item.currency)}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[13px]">
                        <button
                          type="button"
                          onClick={() => onOpenInFeed(item.reference || item.title.slice(0, 32))}
                          className="inline-flex items-center gap-1 text-[#1A4B84] font-medium hover:underline"
                        >
                          <span>Ouvrir dans le flux</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#52525B] font-medium hover:text-[#18181B]"
                        >
                          <span>Portail officiel</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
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
  lang: Lang;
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

export function AiSettingsView({ lang, facets, onNavigate }: AiSettingsViewProps) {
  const [prefs, setPrefs] = useState<AiPreferences>(DEFAULT_PREFS);
  const [includeText, setIncludeText] = useState('');
  const [excludeText, setExcludeText] = useState('');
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
      setToast(lang === 'ar' ? 'تم حفظ إعدادات الذكاء الاصطناعي' : 'Paramètres IA enregistrés');
      if (runAfter) {
        onNavigate('normal');
      }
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

  return (
    <div className="flex-1 px-4 py-6 lg:px-9 lg:py-8 pb-24 md:pb-9 flex flex-col gap-6 max-w-[1000px] w-full mx-auto min-w-0">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#18181B]">
            {lang === 'ar' ? 'إعدادات الذكاء الاصطناعي و Normal' : 'Paramètres de votre Assistant IA & Scan Normal'}
          </h1>
          <p className="text-[13px] text-[#71717A]">
            {lang === 'ar'
              ? 'اضبط قواعد الأولوية والكلمات المفتاحية ومجال الميزانية التي يعتمدها الذكاء الاصطناعي.'
              : "Réglez les critères exacts que l'IA applique lors de vos conversations et du scan Normal mensuel."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('normal')}
          className="self-start inline-flex items-center gap-1.5 rounded-lg bg-[#EFF4FA] text-[#1A4B84] px-3.5 py-2 text-[13px] font-medium"
        >
          <Zap className="w-4 h-4" />
          <span>Ouvrir Normal</span>
        </button>
      </header>

      {loading ? (
        <div className="rounded-[14px] bg-white border border-[#ECEEF2] p-8 text-[14px] text-[#71717A]">
          Chargement de vos paramètres...
        </div>
      ) : (
        <div className="rounded-[16px] bg-white border border-[#ECEEF2] p-6 flex flex-col gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-semibold">Types de marchés inclus dans Normal</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => toggleKind('ao')}
                  className={`rounded-lg border px-4 py-2 text-[13px] font-medium ${
                    prefs.include_kinds.includes('ao')
                      ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                      : 'bg-white border-[#ECEEF2] text-[#52525B]'
                  }`}
                >
                  Appels d&apos;offres (AO)
                </button>
                <button
                  type="button"
                  onClick={() => toggleKind('bdc')}
                  className={`rounded-lg border px-4 py-2 text-[13px] font-medium ${
                    prefs.include_kinds.includes('bdc')
                      ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                      : 'bg-white border-[#ECEEF2] text-[#52525B]'
                  }`}
                >
                  Bons de commande (BDC)
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-semibold">Priorité de classement</label>
              <select
                value={prefs.priority_mode}
                onChange={(e) =>
                  setPrefs({ ...prefs, priority_mode: e.target.value as AiPreferences['priority_mode'] })
                }
                className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px]"
              >
                <option value="balanced">Équilibré (Secteur + Région + Urgence)</option>
                <option value="urgency">Urgence d&apos;abord (Clôture la plus proche)</option>
                <option value="budget">Budget élevé d&apos;abord (Grands marchés)</option>
                <option value="exclusive">Exclusifs hors PMMP prioritaires</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-semibold">Fenêtre du scan mensuel (jours)</label>
              <select
                value={prefs.horizon_days}
                onChange={(e) => setPrefs({ ...prefs, horizon_days: Number(e.target.value) })}
                className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px]"
              >
                <option value={14}>14 jours (court terme)</option>
                <option value={30}>30 jours (ce mois-ci · recommandé)</option>
                <option value={60}>60 jours (anticipation)</option>
              </select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-semibold">Délai minimum de préparation (jours restants)</label>
              <input
                type="number"
                min={0}
                max={30}
                value={prefs.min_days_left}
                onChange={(e) => setPrefs({ ...prefs, min_days_left: Math.max(0, Number(e.target.value) || 0) })}
                className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px] tabular-nums"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-semibold">Budget minimum (DH TTC)</label>
              <input
                type="number"
                min={0}
                placeholder="Ex : 100000"
                value={prefs.min_budget_mad ?? ''}
                onChange={(e) =>
                  setPrefs({ ...prefs, min_budget_mad: e.target.value ? Number(e.target.value) : null })
                }
                className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px] tabular-nums"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-semibold">Budget maximum (DH TTC)</label>
              <input
                type="number"
                min={0}
                placeholder="Ex : 5000000"
                value={prefs.max_budget_mad ?? ''}
                onChange={(e) =>
                  setPrefs({ ...prefs, max_budget_mad: e.target.value ? Number(e.target.value) : null })
                }
                className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-semibold">Mots-clés prioritaires (séparés par virgule)</label>
              <input
                type="text"
                value={includeText}
                onChange={(e) => setIncludeText(e.target.value)}
                placeholder="Ex : voirie, photovoltaïque, cybersécurité, maintenance"
                className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px]"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-semibold">Mots-clés à exclure (séparés par virgule)</label>
              <input
                type="text"
                value={excludeText}
                onChange={(e) => setExcludeText(e.target.value)}
                placeholder="Ex : gardiennage, restauration, nettoyage"
                className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px]"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[13px] font-semibold">Portails prioritaires pour votre IA</label>
            <div className="flex flex-wrap gap-2">
              {facets.sources.map((s) => {
                const active = prefs.preferred_source_codes.includes(s.code);
                return (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => toggleSource(s.code)}
                    className={`rounded-full border px-3 py-1 text-[12px] font-medium ${
                      active
                        ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                        : 'bg-white border-[#ECEEF2] text-[#52525B]'
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[13px] font-semibold">Instructions personnalisées pour l&apos;IA</label>
            <textarea
              rows={3}
              value={prefs.custom_instructions}
              onChange={(e) => setPrefs({ ...prefs, custom_instructions: e.target.value })}
              placeholder="Ex : Privilégier les marchés avec caution ≤ 50 000 DH, signaler les rectificatifs récents et comparer au benchmark P25-P75."
              className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px]"
            />
          </div>

          {toast && <p className="text-[13px] font-medium text-[#1A4B84]">{toast}</p>}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#ECEEF2]">
            <button
              type="button"
              onClick={() => handleSave(false)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-4 py-2 text-[13px] font-medium hover:bg-[#F8F9FB]"
            >
              <Save className="w-4 h-4" />
              <span>Sauvegarder</span>
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A4B84] text-white px-5 py-2 text-[13px] font-medium hover:bg-[#143A66]"
            >
              <Zap className="w-4 h-4" />
              <span>Sauvegarder et lancer Normal →</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
