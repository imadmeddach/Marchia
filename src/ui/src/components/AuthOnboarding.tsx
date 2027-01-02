import {
  Building2,
  Globe2,
  LogOut,
  MapPin,
  Save,
  Search,
  Shield,
  Tag,
  Zap,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchProfile, saveProfile } from '../api';
import { hasRealJwtSession, signInWithGoogle, signInWithNeonAuth, signOutNeonAuth } from '../auth';
import { MarchiaLogo } from './MarchiaLogo';
import { OnboardingWizard } from './OnboardingWizard';
import { AuthComponent } from './ui/sign-up';
import type { FacetsResponse, UserProfile, ViewKey } from '../types';

interface AuthOnboardingProps {
  facets: FacetsResponse;
  existingProfile: UserProfile | null;
  hasSession?: boolean;
  onProfileSaved: (profile: UserProfile | null) => void;
  onNavigate: (view: ViewKey) => void;
  inShell?: boolean;
}

type ProfileSection = 'identity' | 'sectors' | 'regions' | 'sources' | 'security';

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
  hasSession = false,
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

  const [onboardingActive, setOnboardingActive] = useState(
    () => (hasSession || hasRealJwtSession()) && !existingProfile
  );
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  useEffect(() => {
    if (existingProfile) {
      setCompanyName(existingProfile.company_name || '');
      setPhone(existingProfile.phone || '');
      setSelectedSectors(existingProfile.sector_ids || []);
      setSelectedRegions(existingProfile.region_ids || []);
      setSelectedSources(existingProfile.source_codes || []);
    } else if (hasSession || hasRealJwtSession()) {
      setOnboardingActive(true);
    }
  }, [existingProfile, hasSession]);

  const parentSectors = facets.sectors.filter((s) => !s.parent_id);
  const sectorSearchNorm = sectorSearch.trim().toLowerCase();
  const visibleSectors = sectorSearchNorm
    ? facets.sectors.filter((s) => s.name_fr.toLowerCase().includes(sectorSearchNorm))
    : parentSectors;
  const selectedChildSectors = facets.sectors.filter(
    (s) => Boolean(s.parent_id) && selectedSectors.includes(s.id)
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
      await signInWithGoogle('/login');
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
        ((existing?.sector_ids?.length ?? 0) > 0 || Boolean(existing?.phone));

      if (existing && hasPreferences) {
        onProfileSaved(existing);
        setSavedOk(true);
        onNavigate('assistant');
        return;
      }

      setOnboardingDismissed(false);
      setOnboardingActive(true);
      if (existing) onProfileSaved(existing);
      setSavedOk(true);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Erreur de connexion');
    } finally {
      setSaving(false);
    }
  }

  async function handleSignUpComplete() {
    setOnboardingDismissed(false);
    setOnboardingActive(true);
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
        preferred_lang: existingProfile?.preferred_lang || 'fr',
        sector_ids: selectedSectors,
        region_ids: selectedRegions,
        province_ids: existingProfile?.province_ids || [],
        source_codes: selectedSources,
        tender_kinds:
          existingProfile?.tender_kinds && existingProfile.tender_kinds.length > 0
            ? existingProfile.tender_kinds
            : ['ao', 'bdc'],
        min_budget_mad: existingProfile?.min_budget_mad ?? null,
        max_budget_mad: existingProfile?.max_budget_mad ?? null,
        consent_law_0908: true,
        auto_create_alert: true,
        alert_channels: phone.trim() ? ['email', 'telegram', 'whatsapp'] : ['email', 'telegram'],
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

  const needsOnboarding =
    !onboardingDismissed &&
    (onboardingActive ||
      (Boolean(existingProfile) && existingProfile!.sector_ids.length === 0));

  if (needsOnboarding) {
    return (
      <OnboardingWizard
        facets={facets}
        existingProfile={existingProfile}
        inShell={inShell}
        onNavigateHome={() => onNavigate('home')}
        onSignOut={async () => {
          await signOutNeonAuth();
          setOnboardingActive(false);
          setOnboardingDismissed(false);
          onProfileSaved(null);
        }}
        onSkip={() => {
          setOnboardingActive(false);
          setOnboardingDismissed(true);
          onNavigate('assistant');
        }}
        onComplete={(saved) => {
          setOnboardingActive(false);
          setOnboardingDismissed(true);
          onProfileSaved(saved);
          onNavigate('assistant');
        }}
        onOpenAlerts={(saved) => {
          setOnboardingActive(false);
          setOnboardingDismissed(true);
          onProfileSaved(saved);
          onNavigate('alerts');
        }}
      />
    );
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
      <div className="relative min-h-screen bg-[#0D0E0D] text-[#F4F4F2] flex flex-col justify-between overflow-x-hidden">
        {/* Subtle Ambient Obsidian / Forest Slate / Gold Glow */}
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
          <div
            className="absolute -top-36 -left-24 h-[420px] w-[420px] rounded-full blur-3xl opacity-55"
            style={{
              background: 'radial-gradient(circle, rgba(27,48,40,0.7) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute top-1/4 -right-28 h-[360px] w-[360px] rounded-full blur-3xl opacity-25"
            style={{
              background: 'radial-gradient(circle, rgba(250,204,21,0.16) 0%, transparent 70%)',
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.22]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.14) 1px, transparent 0)',
              backgroundSize: '28px 28px',
            }}
          />
        </div>

        <header className="relative z-10 px-4 sm:px-8 h-16 flex items-center justify-between">
          <button type="button" onClick={() => onNavigate('home')} className="flex items-center">
            <MarchiaLogo variant="auto" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className="text-[13px] font-medium text-[#8F9490] hover:text-[#F4F4F2] transition-colors"
          >
            Assistant IA →
          </button>
        </header>

        <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-[420px] rounded-2xl bg-[rgba(255,255,255,0.04)] backdrop-blur-xl border border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.6)] p-5 sm:p-8 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5 text-center">
              <h1 className="text-[22px] font-semibold tracking-tight text-[#F4F4F2]">
                Connexion à Marchia
              </h1>
              <p className="text-[13.5px] text-[#8F9490]">
                Accédez à votre Assistant IA, Scan Normal et suivis.
              </p>
            </div>

            {/* Clean Mode Toggle */}
            <div className="grid grid-cols-2 rounded-xl bg-[rgba(255,255,255,0.04)] p-1 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setStatusMsg(null);
                }}
                className="rounded-lg py-2 text-[13px] font-medium transition-all bg-[#1B3028] text-[#F4F4F2] border border-[#FACC15]/25 shadow-[0_1px_4px_rgba(0,0,0,0.4)]"
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setStatusMsg(null);
                }}
                className="rounded-lg py-2 text-[13px] font-medium transition-all text-[#8F9490] hover:text-[#F4F4F2]"
              >
                Inscription
              </button>
            </div>

            {/* Google Sign-In */}
            <button
              type="button"
              disabled={googleLoading || saving}
              onClick={handleGoogleAuth}
              className="w-full h-11 rounded-xl bg-[rgba(255,255,255,0.04)] border border-white/10 hover:bg-[#1B3028]/60 hover:border-white/20 text-[13.5px] font-medium text-[#F4F4F2] flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
            >
              <GoogleMark />
              <span>{googleLoading ? 'Redirection vers Google...' : 'Continuer avec Google'}</span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[12px] text-[#8F9490] whitespace-nowrap">
                ou par e-mail
              </span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <form onSubmit={handleLoginSubmit} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-email" className="text-[12.5px] font-medium text-[#F4F4F2]">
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
                  className="w-full h-10 rounded-xl bg-[rgba(255,255,255,0.04)] border border-white/10 px-3.5 text-[13.5px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:bg-[#141615] focus:border-[#FACC15]/60 focus:outline-none transition-colors"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-password" className="text-[12.5px] font-medium text-[#F4F4F2]">
                  Mot de passe
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-10 rounded-xl bg-[rgba(255,255,255,0.04)] border border-white/10 px-3.5 text-[13.5px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:bg-[#141615] focus:border-[#FACC15]/60 focus:outline-none transition-colors"
                />
              </div>

              {statusMsg && (
                <p className={`text-[12.5px] font-medium ${savedOk ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                  {statusMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={saving || googleLoading}
                className="mt-1 w-full h-11 rounded-xl bg-[#FACC15] text-[#0D0E0D] text-[13.5px] font-semibold hover:bg-[#FDE047] disabled:opacity-60 transition-colors shadow-[0_6px_20px_rgba(250,204,21,0.18)]"
              >
                {saving ? 'Connexion...' : 'Se connecter'}
              </button>
            </form>

            <div className="pt-2 border-t border-white/10 text-center">
              <button
                type="button"
                onClick={() => {
                  setStatusMsg(null);
                  setMode('signup');
                }}
                className="text-[13px] text-[#8F9490] hover:text-[#F4F4F2] transition-colors"
              >
                Pas encore de compte ?{' '}
                <span className="font-semibold text-[#FACC15] hover:underline">Créer un compte</span>
              </button>
            </div>
          </div>
        </main>

        <footer className="relative z-10 py-5 px-4 text-center text-[12px] text-[#8F9490] flex flex-wrap items-center justify-center gap-4">
          <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-[#F4F4F2] transition-colors">
            Confidentialité (Loi n° 09-08)
          </button>
          <span>·</span>
          <button type="button" onClick={() => onNavigate('home')} className="hover:text-[#F4F4F2] transition-colors">
            Retour à l&apos;accueil
          </button>
        </footer>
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
          ? 'flex-1 flex flex-col min-w-0 max-w-full overflow-x-hidden bg-[#0D0E0D] text-[#F4F4F2]'
          : 'min-h-screen bg-[#0D0E0D] text-[#F4F4F2] w-full max-w-full overflow-x-hidden'
      }
    >
      {!inShell && (
        <header className="h-16 bg-[#0D0E0D] border-b border-white/10 px-4 lg:px-9 flex items-center justify-between">
          <button type="button" onClick={() => onNavigate('home')} className="flex items-center">
            <MarchiaLogo variant="auto" />
          </button>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="text-[13px] font-medium text-[#FACC15] hover:underline"
            >
              Assistant IA
            </button>
          </div>
        </header>
      )}

      <div className="flex-1 px-4 py-6 lg:px-10 lg:py-8 pb-10 max-w-[1040px] w-full mx-auto flex flex-col gap-6 min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#F4F4F2]">
            Compte &amp; Profil
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            {statusMsg && (
              <span className={`text-[12.5px] font-medium ${savedOk ? 'text-[#34D399]' : 'text-[#F87171]'}`}>
                {statusMsg}
              </span>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => handleProfileSave()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[rgba(255,255,255,0.04)] border border-white/10 px-3.5 py-1.5 text-[13px] font-medium text-[#F4F4F2] hover:bg-white/[0.08] disabled:opacity-50 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleProfileSave('normal')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FACC15] text-[#0D0E0D] px-3.5 py-1.5 text-[13px] font-semibold hover:bg-[#FDE047] disabled:opacity-50 transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Enregistrer &amp; Scan Normal</span>
            </button>
          </div>
        </header>

        <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start min-w-0 w-full">
          <aside className="w-full min-w-0 md:w-56 shrink-0 flex flex-col gap-3">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-[#8F9490] absolute start-3 pointer-events-none" />
              <input
                type="search"
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Rechercher"
                className="w-full rounded-lg bg-[rgba(255,255,255,0.04)] border border-white/10 focus:border-[#FACC15]/50 focus:bg-[#141615] ps-8 pe-3 py-1.5 text-[13px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:outline-none"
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
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] whitespace-nowrap border transition-colors ${
                      active
                        ? 'bg-[#1B3028] border-[#FACC15]/25 text-[#F4F4F2] font-medium'
                        : 'border-transparent text-[#8F9490] hover:bg-[rgba(255,255,255,0.04)] hover:text-[#F4F4F2]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-[#8F9490]'}`} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="flex-1 min-w-0 w-full">
            {section === 'identity' && (
              <section className="flex flex-col">
                <h2 className="text-[16px] font-semibold text-[#F4F4F2] pb-3">Profil entreprise</h2>
                <div className="divide-y divide-white/10 border-t border-white/10">
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-[14px] text-[#F4F4F2]">Raison sociale / Entreprise</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ex : Atlas Travaux SARL"
                      className="w-full sm:w-72 rounded-lg bg-[rgba(255,255,255,0.04)] border border-white/10 px-3 py-2 text-[13.5px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:bg-[#141615] focus:border-[#FACC15]/60 focus:outline-none"
                    />
                  </div>
                  <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label className="text-[14px] text-[#F4F4F2]">Téléphone (WhatsApp / Alertes)</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+212 6 12 34 56 78"
                      dir="ltr"
                      className="w-full sm:w-72 rounded-lg bg-[rgba(255,255,255,0.04)] border border-white/10 px-3 py-2 text-[13.5px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:bg-[#141615] focus:border-[#FACC15]/60 focus:outline-none"
                    />
                  </div>
                  <div className="py-4 flex flex-wrap items-center justify-between gap-4">
                    <span className="text-[14px] text-[#F4F4F2]">Session active</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await signOutNeonAuth();
                        onProfileSaved(null);
                        setStatusMsg('Déconnecté.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[rgba(255,255,255,0.04)] border border-white/10 px-3 py-1.5 text-[13px] font-medium text-[#8F9490] hover:text-[#F4F4F2] hover:bg-white/[0.08] transition-colors"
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
                  <h2 className="text-[16px] font-semibold text-[#F4F4F2]">Secteurs d&apos;activité</h2>
                  <span className="text-[12.5px] font-medium text-[#FACC15] tabular-nums">
                    {selectedSectors.length} sélectionné(s)
                  </span>
                </div>
                <input
                  type="search"
                  value={sectorSearch}
                  onChange={(e) => setSectorSearch(e.target.value)}
                  placeholder="Filtrer (BTP, IT, Énergie, Études...)"
                  className="rounded-lg bg-[rgba(255,255,255,0.04)] border border-white/10 px-3 py-2 text-[13px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:bg-[#141615] focus:border-[#FACC15]/60 focus:outline-none"
                />
                {selectedChildSectors.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedChildSectors.map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => toggleId(selectedSectors, child.id, setSelectedSectors)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#1B3028] border border-[#FACC15]/40 text-[#F4F4F2] px-3 py-1 text-[12px] font-medium hover:bg-[#1B3028]/80 transition-colors"
                      >
                        <span className="truncate max-w-[220px]">{child.name_fr}</span>
                        <span className="text-[#FACC15] text-[11px]">×</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="divide-y divide-white/10 border-t border-white/10">
                  {visibleSectors.map((sec) => {
                    const checked = selectedSectors.includes(sec.id);
                    return (
                      <label
                        key={sec.id}
                        className="py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[rgba(255,255,255,0.04)] px-2 rounded-lg transition-colors"
                      >
                        <div className="flex flex-col min-w-0">
                          <span className="text-[14px] text-[#F4F4F2] truncate">{sec.name_fr}</span>
                          <span className="text-[12px] text-[#8F9490] tabular-nums">{sec.tender_count} marchés</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleId(selectedSectors, sec.id, setSelectedSectors)}
                          className="rounded border-white/20 bg-white/5 accent-[#FACC15] text-[#FACC15] focus:ring-[#FACC15]"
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
                  <h2 className="text-[16px] font-semibold text-[#F4F4F2]">Régions cibles</h2>
                  <span className="text-[12.5px] font-medium text-[#FACC15] tabular-nums">
                    {selectedRegions.length || 'Toutes'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 pt-3 border-t border-white/10">
                  {facets.regions.map((r) => {
                    const active = selectedRegions.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleId(selectedRegions, r.id, setSelectedRegions)}
                        className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#1B3028] border-[#FACC15]/60 text-[#F4F4F2]'
                            : 'bg-[rgba(255,255,255,0.04)] border-white/10 text-[#8F9490] hover:text-[#F4F4F2] hover:border-white/25'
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
                  <h2 className="text-[16px] font-semibold text-[#F4F4F2]">Portails surveillés</h2>
                  <span className="text-[12px] text-[#8F9490]">Vide = tous les portails</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-3 border-t border-white/10">
                  {facets.sources.map((s) => {
                    const active = selectedSources.includes(s.code);
                    return (
                      <button
                        key={s.code}
                        type="button"
                        onClick={() => toggleSource(s.code)}
                        className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium border transition-colors ${
                          active
                            ? 'bg-[#1B3028] border-[#FACC15]/60 text-[#F4F4F2]'
                            : 'bg-[rgba(255,255,255,0.04)] border-white/10 text-[#8F9490] hover:text-[#F4F4F2] hover:border-white/25'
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
                <h2 className="text-[16px] font-semibold text-[#F4F4F2] pb-3">Confidentialité &amp; Alertes</h2>
                <div className="divide-y divide-white/10 border-t border-white/10">
                  <div className="py-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-col">
                      <span className="text-[14px] text-[#F4F4F2]">Bot Telegram bidirectionnel</span>
                      <span className="text-[12px] text-[#8F9490]">
                        {existingProfile.telegram_chat_id
                          ? `Lié${existingProfile.telegram_username ? ` (@${existingProfile.telegram_username})` : ''}`
                          : 'Non lié — alertes personnalisées & /normal'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('alerts')}
                      className="rounded-lg bg-[#1B3028] border border-[#2E5244] px-3 py-1.5 text-[13px] font-medium text-[#F4F4F2] hover:border-[#FACC15]/50 transition-colors"
                    >
                      {existingProfile.telegram_chat_id ? 'Configurer alertes' : 'Lier Telegram'}
                    </button>
                  </div>
                  <div className="py-4 flex flex-wrap items-center justify-between gap-4">
                    <span className="text-[14px] text-[#F4F4F2]">Politique Loi n° 09-08</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('privacy')}
                      className="rounded-lg bg-[rgba(255,255,255,0.04)] border border-white/10 px-3 py-1.5 text-[13px] font-medium text-[#F4F4F2] hover:bg-white/[0.08] transition-colors"
                    >
                      Consulter
                    </button>
                  </div>
                  <div className="py-4 flex flex-wrap items-center justify-between gap-4">
                    <span className="text-[14px] text-[#F4F4F2]">Supprimer mon compte &amp; mes données</span>
                    <button
                      type="button"
                      onClick={() => onNavigate('delete-account')}
                      className="rounded-lg bg-red-500/10 border border-red-500/25 px-3 py-1.5 text-[13px] font-medium text-[#F87171] hover:bg-red-500/20 transition-colors"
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
