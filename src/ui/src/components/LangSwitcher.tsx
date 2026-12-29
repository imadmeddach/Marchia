import type { Lang } from '../types';

interface LangSwitcherProps {
  lang: Lang;
  onToggleLang: (lang: Lang) => void;
  dark?: boolean;
}

export function LangSwitcher({ lang, onToggleLang, dark = false }: LangSwitcherProps) {
  return (
    <div
      className={`inline-flex items-center rounded-full border p-0.5 gap-0.5 shrink-0 ${
        dark
          ? 'bg-slate-800 border-slate-700'
          : 'bg-[#F4F5F7] border-[#ECEEF2]'
      }`}
    >
      <button
        type="button"
        onClick={() => onToggleLang('fr')}
        className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
          lang === 'fr'
            ? dark
              ? 'bg-slate-700 text-white'
              : 'bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
            : dark
            ? 'text-slate-400 hover:text-white'
            : 'text-[#71717A] hover:text-[#18181B]'
        }`}
      >
        FR
      </button>
      <button
        type="button"
        onClick={() => onToggleLang('ar')}
        className={`rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
          lang === 'ar'
            ? dark
              ? 'bg-slate-700 text-white'
              : 'bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
            : dark
            ? 'text-slate-400 hover:text-white'
            : 'text-[#71717A] hover:text-[#18181B]'
        }`}
      >
        العربية
      </button>
    </div>
  );
}
