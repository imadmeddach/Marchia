import {
  BellRing,
  Bookmark,
  FileText,
  Gavel,
  Globe2,
  Home,
  ReceiptText,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { COPY } from '../i18n';
import type { Lang, ViewKey } from '../types';

interface NavRailProps {
  lang: Lang;
  view: ViewKey;
  onNavigate: (view: ViewKey) => void;
  companyName?: string | null;
}

export function NavRail({ lang, view, onNavigate, companyName }: NavRailProps) {
  const t = COPY[lang];

  const primaryItems: Array<{ key: ViewKey; label: string; icon: typeof FileText }> = [
    { key: 'ao', label: t.navAo, icon: FileText },
    { key: 'bdc', label: t.navBdc, icon: ReceiptText },
    { key: 'normal', label: t.navNormal, icon: Zap },
    { key: 'assistant', label: t.navAssistant, icon: Sparkles },
    { key: 'results', label: t.navResults, icon: Gavel },
    { key: 'saved', label: t.navSaved, icon: Bookmark },
    { key: 'alerts', label: t.navAlerts, icon: BellRing },
  ];

  const manageItems: Array<{ key: ViewKey; label: string; icon: typeof FileText }> = [
    { key: 'ai-settings', label: t.navAiSettings, icon: SlidersHorizontal },
    { key: 'sources', label: t.navSources, icon: Globe2 },
    { key: 'auth', label: t.navAuth, icon: UserCheck },
    { key: 'home', label: lang === 'ar' ? 'الرئيسية' : 'Accueil', icon: Home },
  ];

  const mobileItems: Array<{ key: ViewKey; label: string; icon: typeof FileText }> = [
    { key: 'ao', label: lang === 'ar' ? 'العروض' : 'Appels', icon: FileText },
    { key: 'normal', label: 'Normal', icon: Zap },
    { key: 'assistant', label: lang === 'ar' ? 'المساعد' : 'IA', icon: Sparkles },
    { key: 'ai-settings', label: lang === 'ar' ? 'إعدادات IA' : 'Réglages IA', icon: SlidersHorizontal },
  ];

  return (
    <>
      <aside className="hidden md:flex md:w-[72px] lg:w-[240px] shrink-0 min-h-screen bg-[#F8F9FB] border-e border-[#ECEEF2] flex-col justify-between p-4 lg:p-6">
        <div className="flex flex-col gap-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center justify-center lg:justify-start gap-3 px-1 pt-1 text-start"
          >
            <div className="w-8 h-8 rounded-lg bg-[#1A4B84] flex items-center justify-center shrink-0">
              <span className="text-white font-semibold text-sm">M</span>
            </div>
            <span className="hidden lg:inline font-semibold text-[17px] text-[#18181B] tracking-tight">
              Marchia
            </span>
          </button>

          <div className="flex flex-col gap-2">
            <span className="hidden lg:block px-3 text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
              {t.workspaceGroup}
            </span>
            <nav className="flex flex-col gap-1">
              {primaryItems.map(({ key, label, icon: Icon }) => {
                const active = view === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onNavigate(key)}
                    className={`flex items-center justify-center lg:justify-start gap-3 rounded-lg px-2.5 lg:px-3 py-2.5 text-[14px] transition-colors ${
                      active
                        ? 'bg-[#FFFFFF] border border-[#ECEEF2] text-[#18181B] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                        : 'text-[#52525B] hover:bg-[#FFFFFF]/70 hover:text-[#18181B]'
                    }`}
                  >
                    <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#1A4B84]' : 'text-[#71717A]'}`} />
                    <span className="hidden lg:inline whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col gap-2">
            <span className="hidden lg:block px-3 text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]">
              {t.manageGroup}
            </span>
            <div className="flex flex-col gap-1">
              {manageItems.map(({ key, label, icon: Icon }) => {
                const active = view === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onNavigate(key)}
                    className={`flex items-center justify-center lg:justify-start gap-3 rounded-lg px-2.5 lg:px-3 py-2.5 text-[14px] transition-colors ${
                      active
                        ? 'bg-[#FFFFFF] border border-[#ECEEF2] text-[#18181B] font-medium'
                        : 'text-[#52525B] hover:bg-[#FFFFFF]/70 hover:text-[#18181B]'
                    }`}
                  >
                    <Icon className={`w-[18px] h-[18px] shrink-0 ${active ? 'text-[#1A4B84]' : 'text-[#71717A]'}`} />
                    <span className="hidden lg:inline whitespace-nowrap">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECEEF2]">
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="w-full flex items-center justify-center lg:justify-start gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-[#FFFFFF]/80 transition-colors"
          >
            <span className="w-8 h-8 rounded-full bg-[#EFF4FA] text-[#1A4B84] flex items-center justify-center text-[12px] font-semibold shrink-0">
              {(companyName || 'M').slice(0, 2).toUpperCase()}
            </span>
            <div className="hidden lg:flex flex-col text-start min-w-0">
              <span className="text-[13px] font-medium text-[#18181B] truncate">
                {companyName || (lang === 'ar' ? 'تسجيل الدخول' : 'Mon entreprise')}
              </span>
              <span className="text-[12px] text-[#71717A] truncate">
                {lang === 'ar' ? 'إعدادات القطاعات' : 'Profil & Secteurs'}
              </span>
            </div>
          </button>
        </div>
      </aside>

      {/* M3 Compact Bottom Navigation Bar (<768px) */}
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FFFFFF] border-t border-[#ECEEF2] px-2 py-1 grid grid-cols-4 gap-1"
      >
        {mobileItems.map(({ key, label, icon: Icon }) => {
          const active = view === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onNavigate(key)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[12px] font-medium ${
                active ? 'bg-[#EFF4FA] text-[#1A4B84]' : 'text-[#52525B]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
