import { useEffect, useRef, useState } from 'react';
import { fetchFacets, fetchProfile } from './api';
import { hasRealJwtSession, resolveNeonAuthSession, signOutNeonAuth } from './auth';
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
  if (p === '/ao' || p === '/app') return 'ao';
  if (p === '/bdc') return 'bdc';
  return 'home';
}

function readTenderParamFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const val = new URLSearchParams(window.location.search).get('tender')?.trim() || '';
  return /^[0-9a-f-]{36}$/i.test(val) ? val : null;
}

const PUBLIC_VIEWS = new Set<ViewKey>(['home', 'auth', 'privacy', 'delete-account']);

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
  const [authBootstrapping, setAuthBootstrapping] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const initial = resolveViewFromPath(window.location.pathname);
    return (
      window.location.search.includes('neon_auth_session_verifier') ||
      (initial !== 'home' && initial !== 'privacy' && initial !== 'delete-account')
    );
  });
  const [searchSeed, setSearchSeed] = useState<{
    q: string;
    sector?: string;
    sources?: string[];
    tenderId?: string | null;
    seedVersion: number;
  }>(() => ({ q: '', tenderId: readTenderParamFromUrl(), seedVersion: 0 }));
  const [assistantSeed, setAssistantSeed] = useState<{ prompt: string; seedVersion: number }>({
    prompt: '',
    seedVersion: 0,
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const authRef = useRef(hasAuthSession || Boolean(profile));

  const checkAuthenticated = () => authRef.current || hasAuthSession || Boolean(profile) || hasRealJwtSession();

  function applyAuthSession(nextProfile: UserProfile | null, nextHasSession?: boolean) {
    const resolved = nextHasSession ?? (Boolean(nextProfile) || hasRealJwtSession());
    authRef.current = resolved || Boolean(nextProfile);
    setProfile(nextProfile);
    setHasAuthSession(resolved);
  }

  function navigateTo(nextView: ViewKey, preserveSeed = false, customSearch = '') {
    if (!PUBLIC_VIEWS.has(nextView) && !checkAuthenticated()) {
      sessionStorage.setItem('marchia_pending_view', nextView);
      setView('auth');
      if (window.location.pathname !== VIEW_ROUTES.auth) {
        window.history.pushState({ view: 'auth' }, '', VIEW_ROUTES.auth);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (!preserveSeed) {
      setSearchSeed((prev) => ({ q: '', seedVersion: prev.seedVersion + 1 }));
    }
    setView(nextView);
    const targetPath = VIEW_ROUTES[nextView] || '/';
    const targetUrl = customSearch ? `${targetPath}${customSearch}` : targetPath;
    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.pushState({ view: nextView }, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  useEffect(() => {
    const onPopState = () => {
      const next = resolveViewFromPath(window.location.pathname);
      if (!PUBLIC_VIEWS.has(next) && !checkAuthenticated()) {
        sessionStorage.setItem('marchia_pending_view', next);
        setView('auth');
        return;
      }
      setView(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [hasAuthSession, profile]);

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
          authRef.current = true;
          setHasAuthSession(true);
          const prof = await fetchProfile().catch(() => null);
          setProfile(prof);
          const pendingPrompt = sessionStorage.getItem('marchia_pending_prompt');
          const pendingView = sessionStorage.getItem('marchia_pending_view') as ViewKey | null;
          const pendingTender = sessionStorage.getItem('marchia_pending_tender');
          if (pendingTender && prof && prof.sector_ids.length > 0) {
            sessionStorage.removeItem('marchia_pending_tender');
            sessionStorage.removeItem('marchia_pending_view');
            setSearchSeed((prev) => ({ q: '', tenderId: pendingTender, seedVersion: prev.seedVersion + 1 }));
            setView('ao');
            window.history.replaceState({ view: 'ao' }, '', `${VIEW_ROUTES.ao}?tender=${encodeURIComponent(pendingTender)}`);
          } else if (pendingPrompt && prof && prof.sector_ids.length > 0) {
            sessionStorage.removeItem('marchia_pending_prompt');
            sessionStorage.removeItem('marchia_pending_view');
            setAssistantSeed((prev) => ({ prompt: pendingPrompt, seedVersion: prev.seedVersion + 1 }));
            setView('assistant');
            window.history.replaceState({ view: 'assistant' }, '', VIEW_ROUTES.assistant);
          } else if (cameFromOAuth && prof && prof.sector_ids.length > 0) {
            const target = pendingView && !PUBLIC_VIEWS.has(pendingView) ? pendingView : 'assistant';
            sessionStorage.removeItem('marchia_pending_view');
            setView(target);
            window.history.replaceState({ view: target }, '', VIEW_ROUTES[target]);
          }
        } else {
          setHasAuthSession(false);
          const current = resolveViewFromPath(window.location.pathname);
          const deepTender = readTenderParamFromUrl();
          if (deepTender) {
            sessionStorage.setItem('marchia_pending_tender', deepTender);
          }
          if (!PUBLIC_VIEWS.has(current)) {
            sessionStorage.setItem('marchia_pending_view', current);
            setView('auth');
            window.history.replaceState({ view: 'auth' }, '', VIEW_ROUTES.auth);
          }
        }
      })
      .catch(() => {
        const current = resolveViewFromPath(window.location.pathname);
        if (!PUBLIC_VIEWS.has(current)) {
          setView('auth');
          window.history.replaceState({ view: 'auth' }, '', VIEW_ROUTES.auth);
        }
      })
      .finally(() => setAuthBootstrapping(false));
  }, []);

  if (view === 'home') {
    return (
      <HomeLanding
        onNavigate={navigateTo}
        sources={facets.sources}
        onSearch={(q) => {
          if (!checkAuthenticated()) {
            sessionStorage.setItem('marchia_pending_prompt', q);
            sessionStorage.setItem('marchia_pending_view', 'assistant');
            navigateTo('auth');
            return;
          }
          setAssistantSeed((prev) => ({ prompt: q, seedVersion: prev.seedVersion + 1 }));
          navigateTo('assistant', true);
        }}
      />
    );
  }

  if (view === 'privacy' || view === 'delete-account') {
    return (
      <PrivacyPage
        mode={view === 'privacy' ? 'privacy' : 'delete'}
        onNavigate={navigateTo}
        onAccountDeleted={() => {
          applyAuthSession(null, false);
          sessionStorage.removeItem('marchia_pending_view');
          sessionStorage.removeItem('marchia_pending_prompt');
          sessionStorage.removeItem('marchia_pending_tender');
        }}
      />
    );
  }

  if (authBootstrapping && !profile && !hasAuthSession) {
    return (
      <div className="min-h-screen bg-[#0D0E0D] text-[#F4F4F2] flex flex-col items-center justify-center gap-3 px-4">
        <div className="w-6 h-6 rounded-full border-2 border-[#1B3028] border-t-[#FACC15] animate-spin" />
        <p className="text-[13.5px] font-medium text-[#8F9490]">
          Vérification de votre session...
        </p>
      </div>
    );
  }

  if (!checkAuthenticated() || (view === 'auth' && !profile)) {
    return (
      <AuthOnboarding
        facets={facets}
        existingProfile={profile}
        hasSession={hasAuthSession}
        onProfileSaved={(p) => applyAuthSession(p)}
        onNavigate={(nextView: ViewKey) => {
          const pendingPrompt = sessionStorage.getItem('marchia_pending_prompt');
          const pendingView = sessionStorage.getItem('marchia_pending_view') as ViewKey | null;
          const pendingTender = sessionStorage.getItem('marchia_pending_tender');
          if (pendingTender && nextView === 'assistant') {
            sessionStorage.removeItem('marchia_pending_tender');
            sessionStorage.removeItem('marchia_pending_view');
            setSearchSeed((prev) => ({ q: '', tenderId: pendingTender, seedVersion: prev.seedVersion + 1 }));
            navigateTo('ao', true, `?tender=${encodeURIComponent(pendingTender)}`);
            return;
          }
          if (nextView === 'assistant' && pendingPrompt) {
            sessionStorage.removeItem('marchia_pending_prompt');
            sessionStorage.removeItem('marchia_pending_view');
            setAssistantSeed((prev) => ({ prompt: pendingPrompt, seedVersion: prev.seedVersion + 1 }));
            navigateTo('assistant', true);
            return;
          }
          if (pendingView && !PUBLIC_VIEWS.has(pendingView) && nextView === 'assistant') {
            sessionStorage.removeItem('marchia_pending_view');
            navigateTo(pendingView);
            return;
          }
          navigateTo(nextView);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0D0E0D] text-[#F4F4F2] w-full max-w-full overflow-x-hidden">
      <NavRail
        view={view}
        onNavigate={navigateTo}
        companyName={profile?.company_name}
        isAuthenticated={checkAuthenticated()}
        onSignOut={async () => {
          await signOutNeonAuth();
          applyAuthSession(null, false);
          sessionStorage.removeItem('marchia_pending_view');
          sessionStorage.removeItem('marchia_pending_prompt');
          sessionStorage.removeItem('marchia_pending_tender');
          setView('auth');
          window.history.pushState({ view: 'auth' }, '', VIEW_ROUTES.auth);
        }}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
      />
      <div className="flex-1 min-w-0 flex flex-col">
      {view === 'auth' ? (
        <AuthOnboarding
          facets={facets}
          existingProfile={profile}
          hasSession={hasAuthSession}
          onProfileSaved={(p) => applyAuthSession(p)}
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
        <AlertsView onNavigate={navigateTo} facets={facets} profile={profile} />
      ) : (
        <TendersWorkspace
          kind={view === 'bdc' ? 'bdc' : 'ao'}
          facets={facets}
          profile={profile}
          initialQuery={searchSeed.q}
          initialSector={searchSeed.sector}
          initialSources={searchSeed.sources}
          initialTenderId={searchSeed.tenderId}
          seedVersion={searchSeed.seedVersion}
        />
      )}
      </div>
    </div>
  );
}

export default App;
