import {
  BellRing,
  Bookmark,
  ChevronDown,
  FileText,
  Gavel,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ReceiptText,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { COPY } from '../i18n';
import { MarchiaLogo } from './MarchiaLogo';
import type { ViewKey } from '../types';

interface NavRailProps {
  view: ViewKey;
  onNavigate: (view: ViewKey) => void;
  companyName?: string | null;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function NavRail({
  view,
  onNavigate,
  companyName,
  collapsed = false,
  onToggleCollapse,
}: NavRailProps) {
  const t = COPY.fr;
  const [watchOpen, setWatchOpen] = useState(true);
  const [manageOpen, setManageOpen] = useState(true);

  const catalogItems: Array<{ key: ViewKey; label: string; badge?: string; icon: typeof FileText }> = [
    { key: 'ao', label: t.navAo, icon: FileText },
    { key: 'normal', label: t.navNormal, badge: 'Mensuel', icon: Zap },
    { key: 'bdc', label: t.navBdc, icon: ReceiptText },
    { key: 'results', label: t.navResults, icon: Gavel },
  ];

  const watchItems: Array<{ key: ViewKey; label: string; accent: string; icon: typeof Bookmark }> = [
    { key: 'saved', label: t.navSaved, accent: 'text-[#FACC15]', icon: Bookmark },
    { key: 'alerts', label: t.navAlerts, accent: 'text-sky-400', icon: BellRing },
  ];

  const manageItems: Array<{ key: ViewKey; label: string; icon: typeof FileText }> = [
    { key: 'ai-settings', label: t.navAiSettings, icon: SlidersHorizontal },
    { key: 'auth', label: t.navAuth, icon: UserCheck },
    { key: 'home', label: 'Accueil', icon: Home },
  ];

  const mobileItems: Array<{ key: ViewKey; label: string; icon: typeof FileText }> = [
    { key: 'assistant', label: 'IA', icon: Sparkles },
    { key: 'ao', label: 'Appels', icon: FileText },
    { key: 'normal', label: 'Normal', icon: Zap },
    { key: 'ai-settings', label: 'Réglages', icon: SlidersHorizontal },
  ];

  const itemClass = (active: boolean) =>
    `flex items-center justify-center lg:justify-between gap-2.5 rounded-lg px-2.5 lg:px-3 py-2 text-[13.5px] border transition-colors ${
      active
        ? 'bg-[#25272C] border-white/[0.15] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
        : 'border-transparent text-[#A1A1AA] hover:bg-white/[0.05] hover:text-white'
    }`;

  return (
    <>
      {collapsed && onToggleCollapse && (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Afficher le menu"
          title="Afficher le menu"
          className="hidden md:inline-flex fixed top-4 start-4 z-30 items-center justify-center w-9 h-9 rounded-lg bg-[#16171A] border border-white/15 text-[#E4E4E7] hover:text-white hover:border-white/30 shadow-md transition-colors"
        >
          <PanelLeftOpen className="w-4 h-4" />
        </button>
      )}

      <aside
        className={`${
          collapsed ? 'hidden' : 'hidden md:flex md:w-[68px] lg:w-[244px]'
        } shrink-0 min-h-screen bg-[#16171A] text-[#E4E4E7] border-e border-black flex-col justify-between p-3 lg:p-3.5 select-none`}
      >
        <div className="flex flex-col gap-4">
          {/* Top Hard-Edge Header (Claude Desktop chrome feel) */}
          <div className="flex items-center justify-between gap-2 px-1.5 pt-1 pb-2 border-b border-white/[0.08]">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center justify-center lg:justify-start min-w-0"
              title="Accueil Marchia"
            >
              <span className="lg:hidden font-extrabold text-[14px] text-white">
                M<span className="text-[#FACC15]">|</span>I
              </span>
              <span className="hidden lg:inline-flex">
                <MarchiaLogo variant="dark" compact />
              </span>
            </button>
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Masquer le menu"
                title="Masquer le menu"
                className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md border border-white/[0.08] text-[#A1A1AA] hover:text-white hover:bg-white/[0.07] hover:border-white/[0.18] transition-colors shrink-0"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Primary Action Button (Assistant IA) */}
          <button
            type="button"
            onClick={() => onNavigate('assistant')}
            className={`flex items-center justify-center lg:justify-start gap-2.5 rounded-lg px-2.5 lg:px-3 py-2 text-[13.5px] font-medium border transition-colors ${
              view === 'assistant'
                ? 'bg-[#26282E] border-[#FACC15]/50 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                : 'bg-[#1E2025] border-white/[0.12] text-white hover:bg-[#26282E] hover:border-white/[0.22]'
            }`}
          >
            <Plus className="w-4 h-4 text-[#FACC15] shrink-0" />
            <span className="hidden lg:inline whitespace-nowrap">{t.navAssistant}</span>
          </button>

          {/* Core Search & Tendering Navigation */}
          <nav className="flex flex-col gap-0.5">
            {catalogItems.map(({ key, label, badge, icon: Icon }) => {
              const active = view === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onNavigate(key)}
                  className={itemClass(active)}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-[#8E8E98]'}`} />
                    <span className="hidden lg:inline truncate">{label}</span>
                  </span>
                  {badge && (
                    <span className="hidden lg:inline-flex rounded bg-white/[0.08] border border-white/[0.1] px-1.5 py-0.5 text-[10px] font-medium text-[#D4D4D8]">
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
              className="hidden lg:flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] hover:text-[#A1A1AA] transition-colors"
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
                      onClick={() => onNavigate(key)}
                      className={itemClass(active)}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? accent : 'text-[#8E8E98]'}`} />
                        <span className="hidden lg:inline truncate">{label}</span>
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
              className="hidden lg:flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#71717A] hover:text-[#A1A1AA] transition-colors"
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
                      onClick={() => onNavigate(key)}
                      className={itemClass(active)}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-[#8E8E98]'}`} />
                        <span className="hidden lg:inline truncate">{label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Profile Bar */}
        <div className="pt-3 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="w-full flex items-center justify-center lg:justify-start gap-2.5 rounded-lg border border-white/[0.08] bg-[#1D1F23] px-2 py-2 hover:bg-[#25272C] hover:border-white/[0.16] transition-colors"
          >
            <span className="w-7 h-7 rounded-md bg-[#2A2D34] border border-white/10 text-[#FACC15] flex items-center justify-center text-[11.5px] font-bold shrink-0">
              {(companyName || 'M').slice(0, 2).toUpperCase()}
            </span>
            <div className="hidden lg:flex flex-col text-start min-w-0">
              <span className="text-[12.5px] font-medium text-white truncate">
                {companyName || 'Mon entreprise'}
              </span>
              <span className="text-[11px] text-[#8E8E98] truncate">
                Profil &amp; Secteurs
              </span>
            </div>
          </button>
        </div>
      </aside>

      {/* Dark Hard-Edged Mobile Bottom Bar (<768px) */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#16171A] border-t border-black px-2 py-1.5 grid grid-cols-4 gap-1"
      >
        {mobileItems.map(({ key, label, icon: Icon }) => {
          const active = view === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onNavigate(key)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11.5px] font-medium border ${
                active
                  ? 'bg-[#25272C] border-white/15 text-white'
                  : 'border-transparent text-[#A1A1AA]'
              }`}
            >
              <Icon className={`w-[17px] h-[17px] ${active ? 'text-[#FACC15]' : ''}`} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
