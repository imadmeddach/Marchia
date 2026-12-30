import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Globe2,
  LogOut,
  MapPin,
  Phone,
  Save,
  Search,
  Shield,
  Sparkles,
  Tag,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchProfile, saveProfile } from '../api';
import { signInWithGoogle, signInWithNeonAuth, signOutNeonAuth } from '../auth';
import { MarchiaLogo } from './MarchiaLogo';
import { AuthComponent } from './ui/sign-up';
import type { FacetsResponse, UserProfile, ViewKey } from '../types';

interface AuthOnboardingProps {
  facets: FacetsResponse;
  existingProfile: UserProfile | null;
  onProfileSaved: (profile: UserProfile | null) => void;
  onNavigate: (view: ViewKey) => void;
  inShell?: boolean;
}

type ProfileSection = 'identity' | 'sectors' | 'regions' | 'sources' | 'security';
type OnboardingStep = 'sectors' | 'regions' | 'phone';

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.63H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l4 3.09c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

function getInitialAuthMode(): 'login' | 'signup' {
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/register' || path === '/signup') return 'signup';
  return 'login';
}

export function AuthOnboarding({
  facets,
  existingProfile,
  onProfileSaved,
  onNavigate,
  inShell = false,
}: AuthOnboardingProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(getInitialAuthMode);
  const [section, setSection] = useState<ProfileSection>('identity');
  const [navSearch, setNavSearch] = useState('');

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
  const [googleLoading, setGoogleLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [savedOk, setSavedOk] = useState(false);

  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>('sectors');
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  useEffect(() => {
    if (!existingProfile) return;
    setCompanyName(existingProfile.company_name || '');
    setPhone(existingProfile.phone || '');
    setSelectedSectors(existingProfile.sector_ids || []);
    setSelectedRegions(existingProfile.region_ids || []);
    setSelectedSources(existingProfile.source_codes || []);
  }, [existingProfile]);

  const parentSectors = facets.sectors.filter((s) => !s.parent_id);
  const visibleSectors = parentSectors.filter((s) =>
    s.name_fr.toLowerCase().includes(sectorSearch.toLowerCase())
  );

  function toggleId(list: number[], id: number, setter: (v: number[]) => void) {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  function toggleSource(code: string) {
    setSelectedSources((prev) =>
      prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]
    );
  }

  async function handleGoogleAuth() {
    setGoogleLoading(true);
    setStatusMsg(null);
    setSavedOk(false);
    try {
      await signInWithGoogle('/assistant');
    } catch (err) {
      setStatusMsg(
        err instanceof Error
          ? err.message
          : 'Connexion Google indisponible — vérifiez la configuration OAuth.'
      );
      setGoogleLoading(false);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setSavedOk(false);
    try {
      if (email.trim() && password.length >= 6) {
        await signInWithNeonAuth(email.trim(), password);
      } else if (import.meta.env.DEV) {
        const handle = (email || companyName || 'entreprise-demo')
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '-');
        localStorage.setItem('marchia_token', `dev:${handle}`);
      } else {
        throw new Error(
          'Veuillez saisir une adresse e-mail valide et un mot de passe (6 caractères min.).'
        );
      }

      const existing = await fetchProfile().catch(() => null);
      const hasPreferences =
        Boolean(existing) &&
        ((existing?.sector_ids?.length ?? 0) > 0 || (existing?.region_ids?.length ?? 0) > 0);

      if (existing && hasPreferences) {
        onProfileSaved(existing);
        setSavedOk(true);
        onNavigate('assistant');
        return;
      }

      const initialProfile =
        existing ??
        (await saveProfile({
          company_name: companyName.trim() || 'Mon Entreprise',
          phone: phone.trim() || undefined,
          preferred_lang: 'fr',
          sector_ids: [],
          region_ids: [],
          source_codes: [],
          consent_law_0908: true,
          auto_create_alert: false,
          alert_channels: ['email'],
        }));

      setOnboardingDismissed(false);
      setOnboardingStep('sectors');
      onProfileSaved(initialProfile);
      setSavedOk(true);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Erreur de connexion');
    } finally {
      setSaving(false);
    }
  }

  async function handleSignUpComplete({
    companyName: signedCompany,
    phone: signedPhone,
  }: {
    email: string;
    companyName: string;
    phone: string;
  }) {
    const profile = await saveProfile({
      company_name: signedCompany || 'Mon Entreprise',
      phone: signedPhone || undefined,
      preferred_lang: 'fr',
      sector_ids: [],
      region_ids: [],
      source_codes: [],
      consent_law_0908: true,
      auto_create_alert: false,
      alert_channels: signedPhone ? ['email', 'whatsapp'] : ['email'],
    });
    setCompanyName(profile.company_name || signedCompany);
    setPhone(profile.phone || signedPhone);
    setOnboardingDismissed(false);
    setOnboardingStep('sectors');
    onProfileSaved(profile);
  }

  async function handleProfileSave(redirectTarget?: 'normal' | 'assistant') {
    if (!consent) {
      setStatusMsg('Veuillez accepter la politique Loi n° 09-08.');
      return;
    }
    setSaving(true);
    setStatusMsg(null);
    setSavedOk(false);
    try {
      const profile = await saveProfile({
        company_name: companyName.trim() || existingProfile?.company_name || 'Mon Entreprise',
        phone: phone.trim() || undefined,
        preferred_lang: 'fr',
        sector_ids: selectedSectors,
        region_ids: selectedRegions,
        source_codes: selectedSources,
        consent_law_0908: true,
        auto_create_alert: true,
        alert_channels: phone.trim() ? ['email', 'whatsapp'] : ['email'],
      });
      setOnboardingDismissed(true);
      onProfileSaved(profile);
      setSavedOk(true);
      setStatusMsg('Modifications enregistrées');
      if (redirectTarget) onNavigate(redirectTarget);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  }

  // Dedicated Auth Views when unauthenticated
  if (!existingProfile) {
    if (mode === 'signup') {
      return (
        <AuthComponent
          onComplete={handleSignUpComplete}
          onSwitchToLogin={() => {
            setStatusMsg(null);
            setMode('login');
          }}
          onNavigateHome={() => onNavigate('home')}
          onNavigatePrivacy={() => onNavigate('privacy')}
          onNavigateAssistant={() => onNavigate('assistant')}
        />
      );
    }

    return (
      <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] flex flex-col justify-between">
        <header className="px-4 sm:px-8 h-16 flex items-center justify-between">
          <button type="button" onClick={() => onNavigate('home')} className="flex items-center">
            <MarchiaLogo variant="light" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="text-[13px] font-medium text-[#52525B] hover:text-[#111111] transition-colors"
          >
            Assistant IA →
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-[420px] rounded-2xl bg-white border border-[#E5E7EB] shadow-[0_8px_36px_rgba(15,23,42,0.06)] p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5 text-center">
              <h1 className="text-[22px] font-semibold tracking-tight text-[#111111]">
                Connexion à Marchia
              </h1>
              <p className="text-[13.5px] text-[#71717A]">
                Accédez à votre Assistant IA, Scan Normal et suivis.
              </p>
            </div>

            {/* Clean Mode Toggle */}
            <div className="grid grid-cols-2 rounded-xl bg-[#F4F5F7] p-1 border border-[#ECEEF2]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setStatusMsg(null);
                }}
                className="rounded-lg py-2 text-[13px] font-medium transition-all bg-white text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setStatusMsg(null);
                }}
                className="rounded-lg py-2 text-[13px] font-medium transition-all text-[#71717A] hover:text-[#18181B]"
              >
                Inscription
              </button>
            </div>

            {/* Google Sign-In */}
            <button
              type="button"
              disabled={googleLoading || saving}
              onClick={handleGoogleAuth}
              className="w-full h-11 rounded-xl bg-white border border-[#D4D8E0] hover:bg-[#F8F9FB] hover:border-[#A1A1AA] text-[13.5px] font-medium text-[#18181B] flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
            >
              <GoogleMark />
              <span>{googleLoading ? 'Redirection vers Google...' : 'Continuer avec Google'}</span>
            </button>

            <div className="relative flex items-center justify-center">
              <div className="w-full border-t border-[#ECEEF2]" />
              <span className="bg-white px-3 text-[12px] text-[#9CA3AF] whitespace-nowrap">
                ou par e-mail
              </span>
              <div className="w-full border-t border-[#ECEEF2]" />
            </div>

            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-email" className="text-[12.5px] font-medium text-[#3F3F46]">
                  Adresse e-mail
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@entreprise.ma"
                  dir="ltr"
                  className="w-full h-10 rounded-xl bg-[#F8F9FB] border border-[#E5E7EB] px-3.5 text-[13.5px] text-[#18181B] focus:bg-white focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-password" className="text-[12.5px] font-medium text-[#3F3F46]">
                  Mot de passe
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 rounded-xl bg-[#F8F9FB] border border-[#E5E7EB] px-3.5 text-[13.5px] text-[#18181B] focus:bg-white focus:border-[#111111] focus:outline-none"
                />
              </div>

              {statusMsg && (
                <p className={`text-[12.5px] font-medium ${savedOk ? 'text-[#047857]' : 'text-[#B91C1C]'}`}>
                  {statusMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={saving || googleLoading}
                className="mt-1 w-full h-11 rounded-xl bg-[#111111] text-white text-[13.5px] font-medium hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>

            <div className="pt-2 border-t border-[#ECEEF2] text-center">
              <button
                type="button"
                onClick={() => {
                  setStatusMsg(null);
                  setMode('signup');
                }}
                className="text-[13px] text-[#71717A] hover:text-[#18181B] transition-colors"
              >
                Pas encore de compte ?{' '}
                <span className="font-semibold text-[#1A4B84] hover:underline">Créer un compte</span>
              </button>
            </div>
          </div>
        </main>

        <footer className="py-5 px-4 text-center text-[12px] text-[#71717A] flex flex-wrap items-center justify-center gap-4">
          <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#18181B]">
            Confidentialité (Loi n° 09-08)
          </button>
          <span>·</span>
          <button type="button" onClick={() => onNavigate('home')} className="hover:text-[#18181B]">
            Retour à l&apos;accueil
          </button>
        </footer>
      </div>
    );
  }

  // Post-Signup Multi-Step Onboarding View when user has empty sectors & regions
  const needsOnboarding =
    !onboardingDismissed &&
    existingProfile.sector_ids.length === 0 &&
    existingProfile.region_ids.length === 0;

  if (needsOnboarding) {
    const onboardingSteps: Array<{ id: OnboardingStep; num: string; label: string }> = [
      { id: 'sectors', num: '1', label: 'Secteurs' },
      { id: 'regions', num: '2', label: 'Régions' },
      { id: 'phone', num: '3', label: 'Téléphone & Alertes' },
    ];
    const stepIdx = onboardingSteps.findIndex((s) => s.id === onboardingStep);

    return (
      <div
        className={
          inShell
            ? 'flex-1 flex flex-col min-w-0 max-w-full overflow-x-hidden bg-[#FCFCFD]'
            : 'min-h-screen bg-[#FCFCFD] text-[#18181B] flex flex-col justify-between overflow-x-hidden'
        }
      >
        {!inShell && (
          <header className="h-16 bg-[#FCFCFD] border-b border-[#ECEEF2] px-4 lg:px-9 flex items-center justify-between">
            <button type="button" onClick={() => onNavigate('home')} className="flex items-center">
              <MarchiaLogo variant="light" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="text-[13px] font-medium text-[#52525B] hover:text-[#18181B]"
            >
              Passer vers Assistant IA →
            </button>
          </header>
        )}

        <main className="flex-1 px-4 py-6 lg:px-10 lg:py-10 max-w-[780px] w-full mx-auto flex flex-col gap-6">
          {/* Top Progress Card */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF4FA] border border-[#1A4B84]/15 px-3 py-1 text-[12px] font-medium text-[#1A4B84]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Configuration rapide PME
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOnboardingDismissed(true)}
                className="text-[12.5px] font-medium text-[#71717A] hover:text-[#18181B] transition-colors"
              >
                Paramètres complets →
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {onboardingSteps.map((st, idx) => {
                const active = st.id === onboardingStep;
                const done = idx < stepIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setOnboardingStep(st.id)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-start transition-all ${
                      active
                        ? 'bg-white border-[#1A4B84] shadow-[0_2px_10px_rgba(26,75,132,0.08)]'
                        : done
                        ? 'bg-[#EFF4FA]/60 border-[#1A4B84]/30 text-[#1A4B84]'
                        : 'bg-[#F8F9FB] border-[#ECEEF2] text-[#71717A]'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-[#1A4B84] text-white'
                          : done
                          ? 'bg-[#1A4B84] text-white'
                          : 'bg-[#ECEEF2] text-[#52525B]'
                      }`}
                    >
                      {done ? <Check className="w-3 h-3" /> : st.num}
                    </span>
                    <span
                      className={`text-[12.5px] sm:text-[13px] font-medium truncate ${
                        active ? 'text-[#18181B]' : done ? 'text-[#1A4B84]' : 'text-[#52525B]'
                      }`}
                    >
                      {st.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step Card */}
          <div className="rounded-2xl bg-white border border-[#ECEEF2] shadow-[0_4px_24px_rgba(15,23,42,0.04)] p-5 sm:p-7 flex flex-col gap-5">
            {onboardingStep === 'sectors' && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <h1 className="text-[19px] sm:text-[21px] font-semibold tracking-tight text-[#18181B]">
                      Dans quels secteurs intervenez-vous ?
                    </h1>
                    <p className="text-[13.5px] text-[#71717A]">
                      Sélectionnez vos domaines d&apos;activité pour calibrer votre Assistant IA et votre Scan Normal.
                    </p>
                  </div>
                  <span className="rounded-full bg-[#EFF4FA] px-3 py-1 text-[12px] font-medium text-[#1A4B84] tabular-nums shrink-0">
                    {selectedSectors.length} sélectionné(s)
                  </span>
                </div>

                <div className="relative flex items-center">
                  <Search className="w-4 h-4 text-[#9CA3AF] absolute start-3.5 pointer-events-none" />
                  <input
                    type="search"
                    value={sectorSearch}
                    onChange={(e) => setSectorSearch(e.target.value)}
                    placeholder="Rechercher un secteur (BTP, IT, Énergie, Études, Santé...)"
                    className="w-full rounded-xl bg-[#F4F5F7] border border-transparent focus:border-[#1A4B84] focus:bg-white ps-10 pe-3.5 py-2.5 text-[13.5px] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pe-1">
                  {visibleSectors.map((sec) => {
                    const checked = selectedSectors.includes(sec.id);
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => toggleId(selectedSectors, sec.id, setSelectedSectors)}
                        className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-start transition-colors ${
                          checked
                            ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                            : 'bg-white border-[#ECEEF2] hover:border-[#D4D8E0] text-[#18181B]'
                        }`}
                      >
                        <div className="min-w-0 flex flex-col">
                          <span className="text-[13.5px] font-medium truncate">{sec.name_fr}</span>
                          <span className="text-[11.5px] text-[#71717A] tabular-nums">
                            {sec.tender_count} marchés ouverts
                          </span>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-[#1A4B84] border-[#1A4B84] text-white'
                              : 'border-[#D4D8E0] bg-white'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                    );
                  })}
                  {visibleSectors.length === 0 && (
                    <p className="col-span-full py-6 text-center text-[13px] text-[#71717A]">
                      Aucun secteur ne correspond à « {sectorSearch} ».
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#ECEEF2]">
                  <button
                    type="button"
                    onClick={() => onNavigate('assistant')}
                    className="text-[13px] font-medium text-[#71717A] hover:text-[#18181B]"
                  >
                    Configurer plus tard
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnboardingStep('regions')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1A4B84] text-white px-5 py-2.5 text-[13.5px] font-medium hover:bg-[#143A66] transition-colors"
                  >
                    <span>Continuer</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {onboardingStep === 'regions' && (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <h1 className="text-[19px] sm:text-[21px] font-semibold tracking-tight text-[#18181B]">
                      Quelles régions ciblez-vous ?
                    </h1>
                    <p className="text-[13.5px] text-[#71717A]">
                      Sélectionnez vos régions d&apos;intervention ou gardez « Tout le Maroc » pour une veille nationale.
                    </p>
                  </div>
                  <span className="rounded-full bg-[#EFF4FA] px-3 py-1 text-[12px] font-medium text-[#1A4B84] tabular-nums shrink-0">
                    {selectedRegions.length === 0 ? 'Tout le Maroc' : `${selectedRegions.length} région(s)`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRegions([])}
                    className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border transition-colors ${
                      selectedRegions.length === 0
                        ? 'bg-[#1A4B84] border-[#1A4B84] text-white'
                        : 'bg-[#F8F9FB] border-[#ECEEF2] text-[#52525B] hover:border-[#D4D8E0]'
                    }`}
                  >
                    Tout le Maroc
                  </button>
                  {facets.regions.map((r) => {
                    const active = selectedRegions.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleId(selectedRegions, r.id, setSelectedRegions)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                            : 'bg-white border-[#ECEEF2] text-[#52525B] hover:border-[#D4D8E0]'
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5 shrink-0 opacity-70" />
                        <span>{r.name_fr}</span>
                        <span className="text-[11px] opacity-70 tabular-nums">({r.tender_count})</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#ECEEF2]">
                  <button
                    type="button"
                    onClick={() => setOnboardingStep('sectors')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-4 py-2 text-[13px] font-medium text-[#52525B] hover:text-[#18181B] hover:bg-[#F8F9FB]"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Retour</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnboardingStep('phone')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1A4B84] text-white px-5 py-2.5 text-[13.5px] font-medium hover:bg-[#143A66] transition-colors"
                  >
                    <span>Continuer</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}

            {onboardingStep === 'phone' && (
              <>
                <div className="flex flex-col gap-1">
                  <h1 className="text-[19px] sm:text-[21px] font-semibold tracking-tight text-[#18181B]">
                    Raison sociale &amp; Téléphone WhatsApp
                  </h1>
                  <p className="text-[13.5px] text-[#71717A]">
                    Activez vos alertes instantanées et accédez immédiatement à l&apos;Assistant IA.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="onb-company" className="text-[12.5px] font-medium text-[#3F3F46]">
                      Raison sociale / Entreprise
                    </label>
                    <div className="relative flex items-center">
                      <Building2 className="w-4 h-4 text-[#9CA3AF] absolute start-3 pointer-events-none" />
                      <input
                        id="onb-company"
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ex : Atlas Travaux SARL"
                        className="w-full h-10 rounded-xl bg-[#F8F9FB] border border-[#ECEEF2] ps-9 pe-3 text-[13.5px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="onb-phone" className="text-[12.5px] font-medium text-[#3F3F46]">
                      Téléphone (WhatsApp / Alertes)
                    </label>
                    <div className="relative flex items-center">
                      <Phone className="w-4 h-4 text-[#9CA3AF] absolute start-3 pointer-events-none" />
                      <input
                        id="onb-phone"
                        type="tel"
                        dir="ltr"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+212 6 12 34 56 78"
                        className="w-full h-10 rounded-xl bg-[#F8F9FB] border border-[#ECEEF2] ps-9 pe-3 text-[13.5px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Summary Pill Row */}
                <div className="rounded-xl bg-[#F8F9FB] border border-[#ECEEF2] p-4 flex flex-wrap gap-4 text-[12.5px] text-[#52525B]">
                  <div>
                    <span className="text-[#71717A]">Secteurs : </span>
                    <span className="font-semibold text-[#18181B] tabular-nums">
                      {selectedSectors.length || 'Tous'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#71717A]">Régions : </span>
                    <span className="font-semibold text-[#18181B] tabular-nums">
                      {selectedRegions.length || 'Tout le Maroc'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#71717A]">Alertes : </span>
                    <span className="font-semibold text-[#1A4B84]">
                      {phone.trim() ? 'E-mail + WhatsApp' : 'E-mail'}
                    </span>
                  </div>
                </div>

                {statusMsg && (
                  <p className={`text-[12.5px] font-medium ${savedOk ? 'text-[#047857]' : 'text-[#B91C1C]'}`}>
                    {statusMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#ECEEF2]">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setOnboardingStep('regions')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEEF2] bg-white px-4 py-2 text-[13px] font-medium text-[#52525B] hover:text-[#18181B] hover:bg-[#F8F9FB]"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Retour</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleProfileSave('assistant')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1A4B84] text-white px-5 py-2.5 text-[13.5px] font-medium hover:bg-[#143A66] disabled:opacity-60 transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{saving ? 'Enregistrement...' : 'Terminer & ouvrir Assistant IA'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
    );
  }

  // Signed-in Profile & Preferences Management View
  const navItems: Array<{ id: ProfileSection; label: string; icon: typeof Building2 }> = [
    { id: 'identity', label: 'Profil entreprise', icon: Building2 },
    { id: 'sectors', label: `Secteurs (${selectedSectors.length})`, icon: Tag },
    { id: 'regions', label: `Régions (${selectedRegions.length})`, icon: MapPin },
    { id: 'sources', label: `Portails (${selectedSources.length || 'Tous'})`, icon: Globe2 },
    { id: 'security', label: 'Confidentialité', icon: Shield },
  ];

  const q = navSearch.trim().toLowerCase();
  const visibleNav = q ? navItems.filter((n) => n.label.toLowerCase().includes(q)) : navItems;

  return (
    <div
      className={
        inShell
          ? 'flex-1 flex flex-col min-w-0 max-w-full overflow-x-hidden'
          : 'min-h-screen bg-[#FCFCFD] text-[#18181B] w-full max-w-full overflow-x-hidden'
      }
    >
      {!inShell && (
        <header className="h-16 bg-[#FCFCFD] border-b border-[#ECEEF2] px-4 lg:px-9 flex items-center justify-between">
          <button type="button" onClick={() => onNavigate('home')} className="flex items-center">
            <MarchiaLogo variant="light" />
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="text-[13px] font-medium text-[#1A4B84] hover:underline"
            >
              Assistant IA
            </button>
          </div>
        </header>
      )}

      <div className="flex-1 px-4 py-6 lg:px-10 lg:py-8 pb-10 max-w-[1040px] w-full mx-auto flex flex-col gap-6 min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#ECEEF2] pb-4">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#18181B]">
            Compte &amp; Profil
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            {statusMsg && (
              <span className={`text-[12.5px] font-medium ${savedOk ? 'text-[#047857]' : 'text-[#B91C1C]'}`}>
                {statusMsg}
              </span>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => handleProfileSave()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#ECEEF2] px-3.5 py-1.5 text-[13px] font-medium text-[#18181B] hover:bg-[#F8F9FB] disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleProfileSave('normal')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1A4B84] text-white px-3.5 py-1.5 text-[13px] font-medium hover:bg-[#143A66] disabled:opacity-50"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Enregistrer &amp; Scan Normal</span>
            </button>
          </div>
        </header>

        <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start min-w-0 w-full">
          <aside className="w-full min-w-0 md:w-56 shrink-0 flex flex-col gap-3">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute start-3 pointer-events-none" />
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Rechercher"
                className="w-full rounded-lg bg-[#F4F5F7] border border-transparent focus:border-[#D4D8E0] focus:bg-white ps-8 pe-3 py-1.5 text-[13px] placeholder:text-[#9CA3AF] focus:outline-none"
              />
            </div>

            <nav className="flex flex-wrap md:flex-col gap-1.5 w-full min-w-0">
              {visibleNav.map(({ id, label, icon: Icon }) => {
                const active = section === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSection(id)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#F4F5F7] text-[#18181B] font-medium'
                        : 'text-[#52525B] hover:bg-[#F8F9FB] hover:text-[#18181B]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-[#71717A]" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="flex-1 min-w-0 w-full">
            {section === 'identity' && (
              <section className="flex flex-col">
                <h2 className="text-[16px] font-semibold text-[#18181B] pb-3">Profil entreprise</h2>
                <div className="divide-y divide-[#ECEEF2] border-t border-[#ECEEF2]">
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-[14px] text-[#18181B]">Raison sociale / Entreprise</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ex : Atlas Travaux SARL"
                      className="w-full sm:w-72 rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                    />
                  </div>
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-[14px] text-[#18181B]">Téléphone (WhatsApp / Alertes)</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+212 6 12 34 56 78"
                      dir="ltr"
                      className="w-full sm:w-72 rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] px-3 py-2 text-[13.5px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                    />
                  </div>
                  <div className="py-4 flex items-center justify-between gap-4">
                    <span className="text-[14px] text-[#18181B]">Session active</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await signOutNeonAuth();
                        onProfileSaved(null);
                        setStatusMsg('Déconnecté.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F5F7] px-3 py-1.5 text-[13px] font-medium text-[#52525B] hover:text-[#18181B]"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Se déconnecter</span>
                    </button>
                  </div>
                </div>
              </section>
            )}

            {section === 'sectors' && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-semibold text-[#18181B]">Secteurs d&apos;activité</h2>
                  <span className="text-[12.5px] font-medium text-[#1A4B84] tabular-nums">
                    {selectedSectors.length} sélectionné(s)
                  </span>
                </div>
                <input
                  type="search"
                  value={sectorSearch}
                  onChange={(e) => setSectorSearch(e.target.value)}
                  placeholder="Filtrer (BTP, IT, Énergie, Études...)"
                  className="rounded-lg bg-[#F4F5F7] border border-[#ECEEF2] px-3 py-2 text-[13px] focus:bg-white focus:border-[#1A4B84] focus:outline-none"
                />
                <div className="divide-y divide-[#ECEEF2] border-t border-[#ECEEF2]">
                  {visibleSectors.map((sec) => {
                    const checked = selectedSectors.includes(sec.id);
                    return (
                      <label
                        key={sec.id}
                        className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF9F7] px-1 transition-colors"
                      >
                        <div className="flex flex-col">
                          <span className="text-[14px] text-[#18181B]">{sec.name_fr}</span>
                          <span className="text-[12px] text-[#71717A] tabular-nums">{sec.tender_count} marchés</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleId(selectedSectors, sec.id, setSelectedSectors)}
                          className="rounded text-[#1A4B84]"
                        />
                      </label>
                    );
                  })}
                </div>
              </section>
            )}

            {section === 'regions' && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-semibold text-[#18181B]">Régions cibles</h2>
                  <span className="text-[12.5px] font-medium text-[#1A4B84] tabular-nums">
                    {selectedRegions.length || 'Toutes'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-3 border-t border-[#ECEEF2]">
                  {facets.regions.map((r) => {
                    const active = selectedRegions.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleId(selectedRegions, r.id, setSelectedRegions)}
                        className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                            : 'bg-white border-[#ECEEF2] text-[#52525B] hover:border-[#D4D8E0]'
                        }`}
                      >
                        {r.name_fr}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {section === 'sources' && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-[16px] font-semibold text-[#18181B]">Portails surveillés</h2>
                  <span className="text-[12px] text-[#71717A]">Vide = tous les portails</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-3 border-t border-[#ECEEF2]">
                  {facets.sources.map((s) => {
                    const active = selectedSources.includes(s.code);
                    return (
                      <button
                        key={s.code}
                        type="button"
                        onClick={() => toggleSource(s.code)}
                        className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#EFF4FA] border-[#1A4B84] text-[#1A4B84]'
                            : 'bg-white border-[#ECEEF2] text-[#52525B] hover:border-[#D4D8E0]'
                        }`}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {section === 'security' && (
              <section className="flex flex-col">
                <h2 className="text-[16px] font-semibold text-[#18181B] pb-3">Confidentialité &amp; Données</h2>
                <div className="divide-y divide-[#ECEEF2] border-t border-[#ECEEF2]">
                  <div className="py-4 flex items-center justify-between gap-4">
                    <span className="text-[14px] text-[#18181B]">Politique Loi n° 09-08</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('privacy')}
                      className="rounded-lg bg-[#F4F5F7] px-3 py-1.5 text-[13px] font-medium text-[#18181B] hover:bg-[#ECEEF2]"
                    >
                      Consulter
                    </button>
                  </div>
                  <div className="py-4 flex items-center justify-between gap-4">
                    <span className="text-[14px] text-[#18181B]">Supprimer mon compte &amp; mes données</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('delete-account')}
                      className="rounded-lg bg-[#FEF2F2] px-3 py-1.5 text-[13px] font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
                    >
                      Gérer
                    </button>
                  </div>
                </div>
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
