interface MarchiaLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export function MarchiaLogo({ variant = 'light', compact = false }: MarchiaLogoProps) {
  const isDark = variant === 'dark';
  return (
    <span
      className={`inline-flex items-center font-extrabold tracking-[0.07em] leading-none select-none ${
        compact ? 'text-[14px] sm:text-[15px]' : 'text-[16px] sm:text-[17px]'
      }`}
      aria-label="MARCH|IA"
    >
      <span className={isDark ? 'text-white' : 'text-[#111111]'}>MARCH</span>
      <span
        className={`mx-1.5 inline-block w-[2px] h-3.5 rounded-full ${
          isDark ? 'bg-white/90' : 'bg-[#111111]'
        }`}
        aria-hidden="true"
      />
      <span className="text-[#FACC15]">I</span>
      <span className={isDark ? 'text-white' : 'text-[#111111]'}>A</span>
    </span>
  );
}
