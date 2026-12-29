import { ArrowRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { saveProfile } from '../api';
import { signInWithNeonAuth, signOutNeonAuth, signUpWithNeonAuth } from '../auth';
import type { FacetsResponse, Lang, UserProfile, ViewKey } from '../types';

interface AuthOnboardingProps {
  lang: Lang;
  facets: FacetsResponse;
  existingProfile: UserProfile | null;
  onProfileSaved: (profile: UserProfile) => void;
  onNavigate: (view: ViewKey) => void;
}

export function AuthOnboarding({
  lang,
  facets,
  existingProfile,
  onProfileSaved,
  onNavigate,
}: AuthOnboardingProps) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [companyName, setCompanyName] = useState(existingProfile?.company_name || '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState(existingProfile?.phone || '');
  const [password, setPassword] = useState('');
  const [selectedSectors, setSelectedSectors] = useState<number[]>(existingProfile?.sector_ids || []);
  const [selectedRegions, setSelectedRegions] = useState<number[]>(existingProfile?.region_ids || []);
  const [selectedSources, setSelectedSources] = useState<string[]>(existingProfile?.source_codes || []);
  const [sectorSearch, setSectorSearch] = useState('');
  const [consent, setConsent] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const parentSectors = facets.sectors.filter((s) => !s.parent_id);
  const visibleSectors = parentSectors.filter((s) =>
    `${s.name_fr} ${s.name_ar || ''}`.toLowerCase().includes(sectorSearch.toLowerCase())
  );

  function toggleId(list: number[], id: number, setter: (v: number[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  function toggleSource(code: string) {
    setSelectedSources((prev) =>
      prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]
    );
  }

  async function handleSubmit() {
    if (!consent) {
      setStatusMsg(lang === 'ar' ? 'يرجى الموافقة على سياسة الخصوصية.' : 'Veuillez accepter la politique Loi n° 09-08.');
      return;
    }
    setSaving(true);
    setStatusMsg(null);
    try {
      if (email.trim() && password.length >= 6) {
        if (mode === 'signup') {
          try {
            await signUpWithNeonAuth(email.trim(), password, companyName.trim());
          } catch (signupErr) {
            const msg = signupErr instanceof Error ? signupErr.message.toLowerCase() : '';
            if (msg.includes('exist') || msg.includes('already')) {
              await signInWithNeonAuth(email.trim(), password);
            } else {
              throw signupErr;
            }
          }
        } else {
          await signInWithNeonAuth(email.trim(), password);
        }
      } else if (import.meta.env.DEV) {
        const handle = (email || companyName || 'entreprise-demo').toLowerCase().replace(/[^a-z0-9_-]/g, '-');
        localStorage.setItem('marchia_token', `dev:${handle}`);
      } else {
        throw new Error('Veuillez saisir votre e-mail et un mot de passe (min. 8 caractères).');
      }

      const profile = await saveProfile({
        company_name: companyName || 'Mon Entreprise',
        phone: phone.trim() || undefined,
        preferred_lang: lang,
        sector_ids: selectedSectors,
        region_ids: selectedRegions,
        source_codes: selectedSources,
        consent_law_0908: true,
        auto_create_alert: true,
        alert_channels: phone.trim() ? ['email', 'whatsapp'] : ['email'],
      });
      onProfileSaved(profile);
      onNavigate('normal');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FCFCFD] text-[#18181B]">
      <header className="h-16 bg-[#FCFCFD] border-b border-[#ECEEF2] px-4 lg:px-9 flex items-center justify-between">
        <button type="button" onClick={() => onNavigate('home')} className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#1A4B84] text-white flex items-center justify-center font-semibold text-sm">
            M
          </div>
          <span className="font-semibold text-[17px]">Marchia · Espace sécurisé</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('ao')}
          className="text-[13px] font-medium text-[#1A4B84] hover:underline"
        >
          {lang === 'ar' ? 'العودة إلى الصفقات' : 'Retour aux marchés'}
        </button>
      </header>

      <main className="max-w-6xl mx-auto px-4 lg:px-9 py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 rounded-2xl bg-white border border-[#ECEEF2] p-6 lg:p-7 flex flex-col gap-5">
          <div className="grid grid-cols-2 rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] p-1 gap-1">
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`rounded-md py-2 text-[13px] font-medium ${
                mode === 'signup' ? 'bg-white border border-[#ECEEF2] text-[#18181B]' : 'text-[#71717A]'
              }`}
            >
              Créer un compte
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-md py-2 text-[13px] font-medium ${
                mode === 'login' ? 'bg-white border border-[#ECEEF2] text-[#18181B]' : 'text-[#71717A]'
              }`}
            >
              Connexion
            </button>
          </div>

          <div>
            <h1 className="text-[20px] font-semibold">
              {mode === 'signup' ? 'Démarrez votre veille ciblée' : 'Accédez à votre espace'}
            </h1>
            <p className="text-[13px] text-[#71717A] mt-1">
              Protégé par Neon Auth, cookies HttpOnly et vérification anti-bot Cloudflare Turnstile.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {mode === 'signup' && (
              <div className="flex flex-col gap-1">
                <label className="text-[13px] font-medium">Raison sociale / Entreprise</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex : Atlas Travaux SARL"
                  className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2.5 text-[14px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                />
              </div>
            )}
            <div className="flex flex-col gap-1">
              <label className="text-[13px] font-medium">
                {lang === 'ar' ? 'البريد الإلكتروني' : 'Adresse e-mail'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@gmail.com"
                className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2.5 text-[14px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
              />
            </div>

            {mode === 'signup' && (
              <div className="flex flex-col gap-1">
                <label className="text-[13px] font-medium">
                  {lang === 'ar' ? 'رقم الهاتف (واتساب / التنبيهات)' : 'Numéro de téléphone (WhatsApp / Alertes)'}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+212 6 12 34 56 78"
                  dir="ltr"
                  className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2.5 text-[14px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                />
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label className="text-[13px] font-medium">Mot de passe</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2.5 text-[14px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
              />
            </div>

            {existingProfile && (
              <button
                type="button"
                onClick={async () => {
                  await signOutNeonAuth();
                  setStatusMsg('Déconnecté.');
                }}
                className="self-start text-[12px] text-[#71717A] hover:underline"
              >
                Se déconnecter de cette session
              </button>
            )}

            <div className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-md bg-[#ECFDF5] text-[#047857] flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <div className="flex flex-col">
                  <span className="text-[13px] font-medium">Vérification sécurité active</span>
                  <span className="text-[12px] text-[#71717A]">Cloudflare Turnstile</span>
                </div>
              </div>
              <ShieldCheck className="w-5 h-5 text-[#71717A]" />
            </div>

            <label className="flex items-start gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 rounded border-[#D4D8E0] text-[#1A4B84]"
              />
              <span className="text-[13px] text-[#52525B]">
                J'accepte la{' '}
                <button type="button" onClick={() => onNavigate('privacy')} className="text-[#1A4B84] underline">
                  politique de confidentialité (Loi n° 09-08)
                </button>{' '}
                pour mes alertes et préférences.
              </span>
            </label>

            {statusMsg && <p className="text-[13px] text-[#DC2626]">{statusMsg}</p>}

            <button
              type="button"
              disabled={saving}
              onClick={handleSubmit}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1A4B84] text-white px-4 py-2.5 text-[14px] font-medium hover:bg-[#143A66] disabled:opacity-60"
            >
              <span>{saving ? 'Enregistrement...' : 'Enregistrer mon profil & voir mes marchés'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <section className="lg:col-span-7 rounded-2xl bg-white border border-[#ECEEF2] p-6 lg:p-7 flex flex-col gap-6">
          <div className="pb-4 border-b border-[#ECEEF2]">
            <span className="inline-flex rounded-full bg-[#EFF4FA] text-[#1A4B84] px-2.5 py-1 text-[12px] font-medium">
              Onboarding lié au filtrage « Pour moi »
            </span>
            <h2 className="text-[20px] font-semibold mt-2">Configurez vos secteurs, régions et portails</h2>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-semibold">1. Vos secteurs d'activité (AO & BDC)</span>
              <span className="text-[12px] font-medium text-[#1A4B84] tabular-nums">
                {selectedSectors.length} sélectionnés
              </span>
            </div>
            <input
              type="search"
              value={sectorSearch}
              onChange={(e) => setSectorSearch(e.target.value)}
              placeholder="Rechercher un secteur (BTP, IT, Énergie, Études...)"
              className="rounded-lg bg-[#F8F9FB] border border-[#ECEEF2] px-3 py-2 text-[13px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {visibleSectors.map((sec) => {
                const checked = selectedSectors.includes(sec.id);
                return (
                  <label
                    key={sec.id}
                    className={`rounded-xl border p-3.5 flex items-start gap-2.5 cursor-pointer transition-colors ${
                      checked ? 'bg-[#EFF4FA]/60 border-[#1A4B84]' : 'bg-white border-[#ECEEF2] hover:bg-[#F8F9FB]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleId(selectedSectors, sec.id, setSelectedSectors)}
                      className="mt-0.5 rounded text-[#1A4B84]"
                    />
                    <div className="flex flex-col">
                      <span className={`text-[13px] font-medium ${checked ? 'text-[#1A4B84]' : 'text-[#18181B]'}`}>
                        {lang === 'ar' && sec.name_ar ? sec.name_ar : sec.name_fr}
                      </span>
                      <span className="text-[12px] text-[#71717A] tabular-nums">{sec.tender_count} marchés</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-3 border-t border-[#ECEEF2]">
            <span className="text-[14px] font-semibold">2. Régions cibles (12 Régions du Maroc)</span>
            <div className="flex flex-wrap gap-2">
              {facets.regions.map((r) => {
                const active = selectedRegions.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleId(selectedRegions, r.id, setSelectedRegions)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium border transition-colors ${
                      active
                        ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                        : 'bg-[#F8F9FB] border-[#ECEEF2] text-[#52525B]'
                    }`}
                  >
                    {lang === 'ar' ? r.name_ar : r.name_fr}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-3 border-t border-[#ECEEF2]">
            <span className="text-[14px] font-semibold">3. Portails surveillés (laisser vide = tous)</span>
            <div className="flex flex-wrap gap-2">
              {facets.sources.slice(0, 10).map((s) => {
                const active = selectedSources.includes(s.code);
                return (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => toggleSource(s.code)}
                    className={`rounded-full px-3 py-1 text-[12px] font-medium border transition-colors ${
                      active
                        ? 'bg-[#EEF2FF] border-[#4338CA] text-[#3730A3]'
                        : 'bg-[#F8F9FB] border-[#ECEEF2] text-[#52525B]'
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
