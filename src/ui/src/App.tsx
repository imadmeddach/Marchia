import { useEffect, useState } from 'react';
import { fetchFacets, fetchProfile } from './api';
import { AssistantChat } from './components/AssistantChat';
import { AuthOnboarding } from './components/AuthOnboarding';
import { HomeLanding } from './components/HomeLanding';
import { NavRail } from './components/NavRail';
import { AiSettingsView, NormalScanView } from './components/NormalScanView';
import { AlertsView, PrivacyPage, ResultsView, SavedView, SourcesView } from './components/SecondaryViews';
import { TendersWorkspace } from './components/TendersWorkspace';
import type { FacetsResponse, Lang, UserProfile, ViewKey } from './types';

function resolveInitialView(): ViewKey {
  const p = window.location.pathname;
  if (p === '/confidentialite') return 'privacy';
  if (p === '/suppression-compte') return 'delete-account';
  if (p === '/normal') return 'normal';
  if (p === '/ai-settings') return 'ai-settings';
  if (p === '/assistant') return 'assistant';
  if (p === '/login' || p === '/onboarding') return 'auth';
  if (p === '/ao') return 'ao';
  if (p === '/bdc') return 'bdc';
  return 'home';
}

export function App() {
  const [lang, setLang] = useState<Lang>('fr');
  const [view, setView] = useState<ViewKey>(resolveInitialView);
  const [facets, setFacets] = useState<FacetsResponse>({
    sources: [],
    regions: [],
    provinces: [],
    sectors: [],
  });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [searchSeed, setSearchSeed] = useState<{ q: string; sector?: string }>({ q: '' });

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
        onNavigate={setView}
        sources={facets.sources}
        onSearch={(q, sectorCode) => {
          setSearchSeed({ q, sector: sectorCode });
          setView('ao');
        }}
      />
    );
  }

  if (view === 'auth') {
    return (
      <AuthOnboarding
        lang={lang}
        facets={facets}
        existingProfile={profile}
        onProfileSaved={setProfile}
        onNavigate={setView}
      />
    );
  }

  if (view === 'privacy' || view === 'delete-account') {
    return (
      <PrivacyPage
        mode={view === 'privacy' ? 'privacy' : 'delete'}
        lang={lang}
        onNavigate={setView}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FCFCFD] text-[#18181B] w-full max-w-full overflow-x-hidden">
      <NavRail
        lang={lang}
        view={view}
        onNavigate={setView}
        companyName={profile?.company_name}
      />
      {view === 'assistant' ? (
        <AssistantChat lang={lang} onToggleLang={setLang} onNavigate={setView} />
      ) : view === 'normal' ? (
        <NormalScanView
          lang={lang}
          onToggleLang={setLang}
          onNavigate={setView}
          onOpenInFeed={(q) => {
            setSearchSeed({ q });
            setView('ao');
          }}
        />
      ) : view === 'ai-settings' ? (
        <AiSettingsView lang={lang} facets={facets} onNavigate={setView} />
      ) : view === 'sources' ? (
        <SourcesView sources={facets.sources} />
      ) : view === 'results' ? (
        <ResultsView />
      ) : view === 'saved' ? (
        <SavedView onNavigate={setView} />
      ) : view === 'alerts' ? (
        <AlertsView onNavigate={setView} />
      ) : (
        <TendersWorkspace
          lang={lang}
          onToggleLang={setLang}
          kind={view === 'bdc' ? 'bdc' : 'ao'}
          facets={facets}
          profile={profile}
          initialQuery={searchSeed.q}
          initialSector={searchSeed.sector}
        />
      )}
    </div>
  );
}

export default App;
