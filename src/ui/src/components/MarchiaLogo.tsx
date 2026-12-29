interface MarchiaLogoProps {
  compact?: boolean;
  darkSurface?: boolean;
}

export function MarchiaLogo({ compact = false, darkSurface = false }: MarchiaLogoProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-[#111111] px-2.5 sm:px-3 py-1 font-extrabold tracking-[0.06em] leading-none select-none ${
        compact ? 'text-[11.5px] sm:text-[13px]' : 'text-[13px] sm:text-[14px]'
      } ${darkSurface ? 'ring-1 ring-white/20' : 'shadow-sm'}`}
      aria-label="MARCH|IA"
    >
      <span className="text-white">MARCH</span>
      <span className="mx-1.5 inline-block w-[1.5px] h-3.5 bg-white/85 rounded-full" aria-hidden="true" />
      <span className="text-[#FACC15]">I</span>
      <span className="text-white">A</span>
    </span>
  );
}
