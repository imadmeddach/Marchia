import { useEffect, useState } from 'react';
import { fetchFacets, fetchProfile } from './api';
import { AssistantChat } from './components/AssistantChat';
import { AuthOnboarding } from './components/AuthOnboarding';
import { HomeLanding } from './components/HomeLanding';
import { NavRail } from './components/NavRail';
import { AiSettingsView, NormalScanView } from './components/NormalScanView';
import { AlertsView, PrivacyPage, ResultsView, SavedView } from './components/SecondaryViews';
import { TendersWorkspace } from './components/TendersWorkspace';
import type { FacetsResponse, Lang, UserProfile, ViewKey } from './types';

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
  if (p === '/login' || p === '/onboarding') return 'auth';
  if (p === '/ao') return 'ao';
  if (p === '/bdc') return 'bdc';
  return 'home';
}

export function App() {
  const [lang, setLang] = useState<Lang>('fr');
  const [view, setView] = useState<ViewKey>(() => resolveViewFromPath(window.location.pathname));
  const [facets, setFacets] = useState<FacetsResponse>({
    sources: [],
    regions: [],
    provinces: [],
    sectors: [],
  });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [searchSeed, setSearchSeed] = useState<{
    q: string;
    sector?: string;
    sources?: string[];
    seedVersion: number;
  }>({ q: '', seedVersion: 0 });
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
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    fetchFacets().then(setFacets).catch(() => {});
    fetchProfile().then(setProfile).catch(() => {});
  }, []);

  if (view === 'home') {
    return (
      <HomeLanding
        lang={lang}
        onToggleLang={setLang}
        onNavigate={navigateTo}
        sources={facets.sources}
        onSearch={(q, sectorCode) => {
          setSearchSeed((prev) => ({ q, sector: sectorCode, seedVersion: prev.seedVersion + 1 }));
          navigateTo('ao', true);
        }}
      />
    );
  }

  if (view === 'auth' && !profile) {
    return (
      <AuthOnboarding
        lang={lang}
        onToggleLang={setLang}
        facets={facets}
        existingProfile={profile}
        onProfileSaved={setProfile}
        onNavigate={navigateTo}
      />
    );
  }

  if (view === 'privacy' || view === 'delete-account') {
    return (
      <PrivacyPage
        mode={view === 'privacy' ? 'privacy' : 'delete'}
        lang={lang}
        onNavigate={navigateTo}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FCFCFD] text-[#18181B] w-full max-w-full overflow-x-hidden">
      <NavRail
        lang={lang}
        view={view}
        onNavigate={navigateTo}
        companyName={profile?.company_name}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
      />
      <div className={`flex-1 min-w-0 flex flex-col ${sidebarCollapsed ? 'md:ps-12' : ''}`}>
      {view === 'auth' ? (
        <AuthOnboarding
          lang={lang}
          onToggleLang={setLang}
          facets={facets}
          existingProfile={profile}
          onProfileSaved={setProfile}
          onNavigate={navigateTo}
          inShell
        />
      ) : view === 'assistant' ? (
        <AssistantChat
          lang={lang}
          onToggleLang={setLang}
          onNavigate={navigateTo}
          onOpenInFeed={({ kind, q, sources }) => {
            setSearchSeed((prev) => ({ q: q || '', sources, seedVersion: prev.seedVersion + 1 }));
            navigateTo(kind, true);
          }}
        />
      ) : view === 'normal' ? (
        <NormalScanView
          lang={lang}
          onToggleLang={setLang}
          onNavigate={navigateTo}
          onOpenInFeed={(q) => {
            setSearchSeed((prev) => ({ q, seedVersion: prev.seedVersion + 1 }));
            navigateTo('ao', true);
          }}
        />
      ) : view === 'ai-settings' ? (
        <AiSettingsView lang={lang} onToggleLang={setLang} facets={facets} onNavigate={navigateTo} />
      ) : view === 'results' ? (
        <ResultsView lang={lang} onToggleLang={setLang} />
      ) : view === 'saved' ? (
        <SavedView lang={lang} onToggleLang={setLang} onNavigate={navigateTo} />
      ) : view === 'alerts' ? (
        <AlertsView lang={lang} onToggleLang={setLang} onNavigate={navigateTo} />
      ) : (
        <TendersWorkspace
          lang={lang}
          onToggleLang={setLang}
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
