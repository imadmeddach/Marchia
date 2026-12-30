import { useEffect, useState } from 'react';
import { fetchFacets, fetchProfile } from './api';
import { hasRealJwtSession, resolveNeonAuthSession } from './auth';
import { AssistantChat } from './components/AssistantChat';
import { AuthOnboarding } from './components/AuthOnboarding';
import { HomeLanding } from './components/HomeLanding';
import { NavRail } from './components/NavRail';
import { AiSettingsView, NormalScanView } from './components/NormalScanView';
import { AlertsView, PrivacyPage, ResultsView, SavedView } from './components/SecondaryViews';
import { TendersWorkspace } from './components/TendersWorkspace';
import type { FacetsResponse, UserProfile, ViewKey } from './types';

const VIEW_ROUTES: Record<ViewKey, string> = {
  home: '/',
  ao: '/ao',
  bdc: '/bdc',
  normal: '/normal',
  assistant: '/assistant',
  results: '/results',
  saved: '/saved',
  alerts: '/alerts',
  'ai-settings': '/ai-settings',
  auth: '/login',
  privacy: '/confidentialite',
  'delete-account': '/suppression-compte',
};

const VIEW_TITLES: Record<ViewKey, string> = {
  home: 'Marchia — Marchés Publics du Maroc',
  ao: "Appels d'offres ouverts — Marchia",
  bdc: 'Bons de commande (BDC) — Marchia',
  normal: 'Scan Normal du mois — Marchia',
  assistant: 'Assistant IA — Marchia',
  results: 'Résultats, PV & Attributions — Marchia',
  saved: 'Mes suivis — Marchia',
  alerts: 'Alertes temps réel — Marchia',
  'ai-settings': 'Paramètres IA — Marchia',
  auth: 'Compte & Profil — Marchia',
  privacy: 'Confidentialité (Loi 09-08) — Marchia',
  'delete-account': 'Suppression de compte — Marchia',
};

function resolveViewFromPath(pathname: string): ViewKey {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/confidentialite') return 'privacy';
  if (p === '/suppression-compte') return 'delete-account';
  if (p === '/normal') return 'normal';
  if (p === '/ai-settings') return 'ai-settings';
  if (p === '/assistant') return 'assistant';
  if (p === '/results') return 'results';
  if (p === '/saved') return 'saved';
  if (p === '/alerts') return 'alerts';
  if (p === '/login' || p === '/register' || p === '/signup' || p === '/onboarding') return 'auth';
  if (p === '/ao') return 'ao';
  if (p === '/bdc') return 'bdc';
  return 'home';
}

export function App() {
  const [view, setView] = useState<ViewKey>(() => resolveViewFromPath(window.location.pathname));
  const [facets, setFacets] = useState<FacetsResponse>({
    sources: [],
    regions: [],
    provinces: [],
    sectors: [],
  });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [hasAuthSession, setHasAuthSession] = useState<boolean>(() => hasRealJwtSession());
  const [authBootstrapping, setAuthBootstrapping] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      (window.location.search.includes('neon_auth_session_verifier') ||
        resolveViewFromPath(window.location.pathname) === 'auth')
  );
  const [searchSeed, setSearchSeed] = useState<{
    q: string;
    sector?: string;
    sources?: string[];
    seedVersion: number;
  }>({ q: '', seedVersion: 0 });
  const [assistantSeed, setAssistantSeed] = useState<{ prompt: string; seedVersion: number }>({
    prompt: '',
    seedVersion: 0,
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  function navigateTo(nextView: ViewKey, preserveSeed = false) {
    if (!preserveSeed) {
      setSearchSeed((prev) => ({ q: '', seedVersion: prev.seedVersion + 1 }));
    }
    setView(nextView);
    const targetPath = VIEW_ROUTES[nextView] || '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ view: nextView }, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  useEffect(() => {
    const onPopState = () => {
      setView(resolveViewFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.title = VIEW_TITLES[view] || 'Marchia — Marchés Publics du Maroc';
  }, [view]);

  useEffect(() => {
    document.documentElement.lang = 'fr';
    document.documentElement.dir = 'ltr';
  }, []);

  useEffect(() => {
    const cameFromOAuth =
      typeof window !== 'undefined' &&
      window.location.search.includes('neon_auth_session_verifier');

    fetchFacets().then(setFacets).catch(() => {});
    resolveNeonAuthSession(cameFromOAuth)
      .then(async (session) => {
        if (session.hasUser) {
          setHasAuthSession(true);
          const prof = await fetchProfile().catch(() => null);
          setProfile(prof);
          if (cameFromOAuth && prof && prof.sector_ids.length > 0) {
            navigateTo('assistant');
          }
        }
      })
      .catch(() => {})
      .finally(() => setAuthBootstrapping(false));
  }, []);

  if (view === 'home') {
    return (
      <HomeLanding
        onNavigate={navigateTo}
        sources={facets.sources}
        onSearch={(q) => {
          setAssistantSeed((prev) => ({ prompt: q, seedVersion: prev.seedVersion + 1 }));
          navigateTo('assistant', true);
        }}
      />
    );
  }

  if (view === 'auth' && authBootstrapping && !profile && !hasAuthSession) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] text-[#18181B] flex flex-col items-center justify-center gap-3 px-4">
        <div className="w-6 h-6 rounded-full border-2 border-[#111111] border-t-[#FACC15] animate-spin" />
        <p className="text-[13.5px] font-medium text-[#52525B]">
          Vérification de votre session...
        </p>
      </div>
    );
  }

  if (view === 'auth' && !profile) {
    return (
      <AuthOnboarding
        facets={facets}
        existingProfile={profile}
        hasSession={hasAuthSession}
        onProfileSaved={(p) => {
          setProfile(p);
          setHasAuthSession(Boolean(p) || hasRealJwtSession());
        }}
        onNavigate={navigateTo}
      />
    );
  }

  if (view === 'privacy' || view === 'delete-account') {
    return (
      <PrivacyPage
        mode={view === 'privacy' ? 'privacy' : 'delete'}
        onNavigate={navigateTo}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FCFCFD] text-[#18181B] w-full max-w-full overflow-x-hidden">
      <NavRail
        view={view}
        onNavigate={navigateTo}
        companyName={profile?.company_name}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
      />
      <div className="flex-1 min-w-0 flex flex-col">
      {view === 'auth' ? (
        <AuthOnboarding
          facets={facets}
          existingProfile={profile}
          hasSession={hasAuthSession}
          onProfileSaved={(p) => {
            setProfile(p);
            setHasAuthSession(Boolean(p) || hasRealJwtSession());
          }}
          onNavigate={navigateTo}
          inShell
        />
      ) : view === 'assistant' ? (
        <AssistantChat
          initialPrompt={assistantSeed.prompt}
          seedVersion={assistantSeed.seedVersion}
          onNavigate={navigateTo}
          onOpenInFeed={({ kind, q, sources }) => {
            setSearchSeed((prev) => ({ q: q || '', sources, seedVersion: prev.seedVersion + 1 }));
            navigateTo(kind, true);
          }}
        />
      ) : view === 'normal' ? (
        <NormalScanView
          onNavigate={navigateTo}
          onOpenInFeed={(q) => {
            setSearchSeed((prev) => ({ q, seedVersion: prev.seedVersion + 1 }));
            navigateTo('ao', true);
          }}
        />
      ) : view === 'ai-settings' ? (
        <AiSettingsView facets={facets} onNavigate={navigateTo} />
      ) : view === 'results' ? (
        <ResultsView />
      ) : view === 'saved' ? (
        <SavedView onNavigate={navigateTo} />
      ) : view === 'alerts' ? (
        <AlertsView onNavigate={navigateTo} />
      ) : (
        <TendersWorkspace
          kind={view === 'bdc' ? 'bdc' : 'ao'}
          facets={facets}
          profile={profile}
          initialQuery={searchSeed.q}
          initialSector={searchSeed.sector}
          initialSources={searchSeed.sources}
          seedVersion={searchSeed.seedVersion}
        />
      )}
      </div>
    </div>
  );
}

export default App;
