import {
  BellRing,
  Bookmark,
  ChevronDown,
  FileText,
  Gavel,
  Home,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ReceiptText,
  SlidersHorizontal,
  Sun,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { Orb } from '@yogesharc/thinking-orbs';
import { useState } from 'react';
import { COPY } from '../i18n';
import { useTheme } from '../theme';
import { MarchiaLogo } from './MarchiaLogo';
import type { ViewKey } from '../types';

interface NavRailProps {
  view: ViewKey;
  onNavigate: (view: ViewKey) => void;
  companyName?: string | null;
  isAuthenticated?: boolean;
  onSignOut?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function NavRail({
  view,
  onNavigate,
  companyName,
  isAuthenticated = false,
  onSignOut,
  collapsed = false,
  onToggleCollapse,
}: NavRailProps) {
  const t = COPY.fr;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [watchOpen, setWatchOpen] = useState(true);
  const [manageOpen, setManageOpen] = useState(true);
  const [theme, , toggleTheme] = useTheme();

  const catalogItems: Array<{ key: ViewKey; label: string; badge?: string; icon: typeof FileText }> = [
    { key: 'ao', label: t.navAo, icon: FileText },
    { key: 'normal', label: t.navNormal, badge: 'Mensuel', icon: Zap },
    { key: 'bdc', label: t.navBdc, icon: ReceiptText },
    { key: 'results', label: t.navResults, icon: Gavel },
  ];

  const watchItems: Array<{ key: ViewKey; label: string; accent: string; icon: typeof Bookmark }> = [
    { key: 'saved', label: t.navSaved, accent: 'text-[#FACC15]', icon: Bookmark },
    { key: 'alerts', label: t.navAlerts, accent: 'text-[#FACC15]', icon: BellRing },
  ];

  const manageItems: Array<{ key: ViewKey; label: string; icon: typeof FileText }> = [
    { key: 'ai-settings', label: t.navAiSettings, icon: SlidersHorizontal },
    { key: 'auth', label: companyName ? t.navAuth : 'Connexion / Inscription', icon: UserCheck },
    { key: 'home', label: 'Accueil', icon: Home },
  ];

  function handleSelect(next: ViewKey) {
    setMobileOpen(false);
    onNavigate(next);
  }

  function renderSidebarBody(isDrawer: boolean) {
    const labelVis = isDrawer ? 'inline' : 'hidden lg:inline';
    const sectionHeaderVis = isDrawer ? 'flex' : 'hidden lg:flex';
    const itemJustify = isDrawer ? 'justify-between' : 'justify-center lg:justify-between';

    const itemClass = (active: boolean) =>
      `flex items-center ${itemJustify} gap-2.5 rounded-lg px-2.5 lg:px-3 py-2 text-[13.5px] border transition-colors ${
        active
          ? 'bg-[#1B3028] border-white/[0.10] text-[#F4F4F2] font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
          : 'border-transparent text-[#8F9490] hover:bg-white/[0.07] hover:text-[#F4F4F2]'
      }`;

    return (
      <>
        <div className="flex flex-col gap-4">
          {/* Top Hard-Edge Header */}
          <div className="flex items-center justify-between gap-2 px-1.5 pt-1 pb-2.5 border-b border-white/[0.08]">
            <button
              type="button"
              onClick={() => handleSelect('home')}
              className="flex items-center min-w-0"
              title="Accueil Marchia"
            >
              {isDrawer ? (
                <MarchiaLogo variant="auto" compact markOnly />
              ) : (
                <>
                  <span className="lg:hidden font-extrabold text-[14px] text-[#F4F4F2]">
                    M<span className="text-[#FACC15]">|</span>I
                  </span>
                  <span className="hidden lg:inline-flex">
                    <MarchiaLogo variant="auto" compact markOnly />
                  </span>
                </>
              )}
            </button>

            {isDrawer ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Fermer le menu"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.10] text-[#8F9490] hover:text-[#F4F4F2] hover:bg-white/[0.07] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              onToggleCollapse && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Masquer le menu"
                  title="Masquer le menu"
                  className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md bg-white/[0.04] border border-white/[0.09] text-[#8F9490] hover:text-[#F4F4F2] hover:bg-white/[0.07] hover:border-white/[0.18] transition-colors shrink-0"
                >
                  <PanelLeftClose className="w-3.5 h-3.5" />
                </button>
              )
            )}
          </div>

          {/* Primary Action Button (Assistant IA) */}
          <button
            type="button"
            onClick={() => handleSelect('assistant')}
            className={`flex items-center ${isDrawer ? 'justify-start' : 'justify-center lg:justify-start'} gap-2.5 rounded-lg px-2.5 lg:px-3 py-2 text-[13.5px] font-medium border transition-colors ${
              view === 'assistant'
                ? 'bg-[#1B3028] border-[#FACC15]/50 text-[#F4F4F2] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'bg-white/[0.04] border-white/[0.10] text-[#F4F4F2] hover:bg-white/[0.07] hover:border-white/[0.18]'
            }`}
          >
            <Plus className="w-4 h-4 text-[#FACC15] shrink-0" />
            <span className={`${labelVis} whitespace-nowrap`}>{t.navAssistant}</span>
          </button>

          {/* Core Search & Tendering Navigation */}
          <nav className="flex flex-col gap-0.5">
            {catalogItems.map(({ key, label, badge, icon: Icon }) => {
              const active = view === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelect(key)}
                  className={itemClass(active)}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-[#8F9490]'}`} />
                    <span className={`${labelVis} truncate`}>{label}</span>
                  </span>
                  {badge && (
                    <span
                      className={`${labelVis} rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
                        active
                          ? 'bg-[#FACC15] border-[#FACC15] text-[#0D0E0D]'
                          : 'bg-white/[0.04] border-white/[0.10] text-[#FACC15]'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Collapsible Section 1: Veille & Suivi */}
          <div className="flex flex-col gap-1 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setWatchOpen((v) => !v)}
              className={`${sectionHeaderVis} items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#8F9490] hover:text-[#F4F4F2] transition-colors`}
            >
              <span>Veille &amp; Suivi</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${watchOpen ? '' : '-rotate-90'}`} />
            </button>
            {watchOpen && (
              <div className="flex flex-col gap-0.5">
                {watchItems.map(({ key, label, accent, icon: Icon }) => {
                  const active = view === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelect(key)}
                      className={itemClass(active)}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? accent : 'text-[#8F9490]'}`} />
                        <span className={`${labelVis} truncate`}>{label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Collapsible Section 2: Entreprise */}
          <div className="flex flex-col gap-1 pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setManageOpen((v) => !v)}
              className={`${sectionHeaderVis} items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#8F9490] hover:text-[#F4F4F2] transition-colors`}
            >
              <span>Entreprise</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${manageOpen ? '' : '-rotate-90'}`} />
            </button>
            {manageOpen && (
              <div className="flex flex-col gap-0.5">
                {manageItems.map(({ key, label, icon: Icon }) => {
                  const active = view === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => handleSelect(key)}
                      className={itemClass(active)}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-[#8F9490]'}`} />
                        <span className={`${labelVis} truncate`}>{label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Theme Toggle & Profile Bar */}
        <div className="pt-3 border-t border-white/[0.08] flex flex-col gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            className={`w-full flex items-center ${isDrawer ? 'justify-between px-2.5' : 'justify-center lg:justify-between lg:px-2.5'} py-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] text-[12px] font-medium text-[#8F9490] hover:text-[#F4F4F2] hover:bg-white/[0.07] transition-colors`}
          >
            <span className={`${labelVis}`}>{theme === 'dark' ? 'Mode clair' : 'Mode sombre'}</span>
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#FACC15] shrink-0" /> : <Moon className="w-3.5 h-3.5 text-[#1B3028] shrink-0" />}
          </button>
          <button
            type="button"
            onClick={() => handleSelect('auth')}
            className={`w-full flex items-center ${isDrawer ? 'justify-start' : 'justify-center lg:justify-start'} gap-2.5 rounded-lg border border-white/[0.09] bg-white/[0.04] px-2.5 py-2 hover:bg-white/[0.07] hover:border-white/[0.16] transition-colors`}
          >
            <span className="w-7 h-7 rounded-md bg-[#1B3028] border border-white/[0.10] text-[#FACC15] flex items-center justify-center text-[11.5px] font-bold shrink-0">
              {(companyName || 'M').slice(0, 2).toUpperCase()}
            </span>
            <div className={`${isDrawer ? 'flex' : 'hidden lg:flex'} flex-col text-start min-w-0`}>
              <span className="text-[12.5px] font-medium text-[#F4F4F2] truncate">
                {companyName || (isAuthenticated ? 'Mon compte' : 'Connexion / Inscription')}
              </span>
              <span className="text-[11px] text-[#8F9490] truncate">
                {companyName || isAuthenticated ? 'Profil & Secteurs' : 'Google ou E-mail'}
              </span>
            </div>
          </button>
          {isAuthenticated && onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Se déconnecter"
              className={`w-full flex items-center ${isDrawer ? 'justify-between px-2.5' : 'justify-center lg:justify-between lg:px-2.5'} py-1.5 rounded-lg border border-white/[0.09] bg-white/[0.04] text-[12px] font-medium text-[#8F9490] hover:text-[#EF4444] hover:bg-white/[0.07] transition-colors`}
            >
              <span className={`${labelVis}`}>Se déconnecter</span>
              <LogOut className="w-3.5 h-3.5 shrink-0" />
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      {/* Unified Mobile Top Bar (<768px) — Obsidian Vercel-crisp header */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] w-full bg-[#0D0E0D]/95 backdrop-blur-xl border-b border-white/[0.09] px-3 py-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Ouvrir le menu de navigation"
          className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.10] text-[#F4F4F2] hover:bg-white/[0.07] active:scale-95 transition-all"
        >
          <Menu className="w-[18px] h-[18px]" />
        </button>

        <button
          type="button"
          onClick={() => handleSelect('home')}
          className="inline-flex items-center justify-center"
          aria-label="Accueil MARCH|IA"
        >
          <MarchiaLogo variant="auto" compact markOnly />
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Mode clair' : 'Mode sombre'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.04] border border-white/[0.10] text-[#F4F4F2]"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-[#FACC15]" /> : <Moon className="w-3.5 h-3.5 text-[#1B3028]" />}
          </button>
          {view === 'assistant' ? (
            <button
              type="button"
              onClick={() => handleSelect('normal')}
              className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/[0.10] px-2.5 py-1.5 text-[12px] font-medium text-[#F4F4F2] hover:bg-white/[0.07] transition-colors"
            >
              <Zap className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>Normal</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelect('assistant')}
              className="inline-flex items-center gap-1 rounded-full bg-[#FACC15] text-[#0D0E0D] px-2.5 py-1.5 text-[12px] font-semibold shadow-sm hover:bg-[#FDE047] transition-colors"
            >
              <Orb state="idle" size={15} paused className="text-[#0D0E0D] shrink-0" />
              <span>IA</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile Slide-Over Obsidian Drawer (<768px) */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            role="presentation"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px] transition-opacity"
          />
          <aside
            aria-label="Menu principal"
            className="relative z-10 w-[282px] max-w-[85vw] h-full bg-[#0D0E0D] text-[#F4F4F2] border-e border-white/[0.09] shadow-2xl flex flex-col justify-between p-3.5 overflow-y-auto animate-fade-slide-up"
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Desktop Expand Button when Collapsed */}
      {collapsed && onToggleCollapse && (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Afficher le menu"
          title="Afficher le menu"
          className="hidden md:inline-flex fixed top-4 start-4 z-30 items-center justify-center w-9 h-9 rounded-lg bg-[#0D0E0D]/95 backdrop-blur-md border border-white/[0.10] text-[#F4F4F2] hover:bg-white/[0.07] hover:border-white/[0.20] shadow-[0_4px_16px_rgba(0,0,0,0.45)] transition-colors"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      )}

      {/* Desktop Persistent Obsidian Sidebar (>=768px) */}
      <aside
        className={`${
          collapsed ? 'hidden' : 'hidden md:flex md:w-[68px] lg:w-[244px]'
        } shrink-0 min-h-screen bg-[#0D0E0D] text-[#F4F4F2] border-e border-white/[0.09] flex-col justify-between p-3 lg:p-3.5 select-none`}
      >
        {renderSidebarBody(false)}
      </aside>
    </>
  );
}
