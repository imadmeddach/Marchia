import NavigationHeader from '../sections/navigation-header/App.jsx';
import AgenticInfrastructureHero from '../sections/agentic-infrastructure-hero/App.jsx';
import BuildAgentsOn from '../sections/build-agents-on/App.jsx';
import RecentlyShipped from '../sections/recently-shipped/App.jsx';
import DeploymentCallToAction from '../sections/deployment-call-to-action/App.jsx';
import FooterSection from '../sections/footer/App.jsx';
import type { FacetSource, ViewKey } from '../types';

interface HomeLandingProps {
  onNavigate: (view: ViewKey) => void;
  onSearch: (query: string) => void;
  sources: FacetSource[];
}

export function HomeLanding({ onNavigate, onSearch, sources }: HomeLandingProps) {
  return (
    <div className="min-h-screen bg-[#0D0E0D] text-[#F4F4F2] overflow-x-clip">
      <div className="navigation-header-root">
        <NavigationHeader onNavigate={onNavigate} />
      </div>

      <main>
        <div className="agentic-infrastructure-hero-root">
          <AgenticInfrastructureHero
            onNavigate={onNavigate}
            onSearch={onSearch}
            sources={sources}
          />
        </div>

        <div className="build-agents-on-root">
          <BuildAgentsOn onNavigate={onNavigate} />
        </div>

        <div className="recently-shipped-root">
          <RecentlyShipped onNavigate={onNavigate} />
        </div>

        <div className="deployment-call-to-action-root">
          <DeploymentCallToAction onNavigate={onNavigate} />
        </div>
      </main>

      <div className="footer-root">
        <FooterSection onNavigate={onNavigate} sources={sources} />
      </div>
    </div>
  );
}
