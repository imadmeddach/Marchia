import { useTheme } from '../theme';

interface MarchiaLogoProps {
  variant?: 'auto' | 'light' | 'dark';
  compact?: boolean;
  markOnly?: boolean;
}

export function MarchiaEmblem({
  size = 24,
  variant = 'auto',
  className = '',
}: {
  size?: number;
  variant?: 'auto' | 'light' | 'dark';
  className?: string;
}) {
  const [theme] = useTheme();
  const isDark = variant === 'auto' ? theme === 'dark' : variant === 'dark';
  const aFill = isDark ? '#F4F4F2' : '#0D0E0D';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Solid gold vertical I bar */}
      <rect x="4" y="4" width="11.5" height="44" fill="#FACC15" />
      {/* Bold geometric chevron A (open base) */}
      <path d="M36.5 4L53 48H41.4L36.5 32.5L31.6 48H20L36.5 4Z" fill={aFill} />
    </svg>
  );
}

export function MarchiaLogo({
  variant = 'auto',
  compact = false,
  markOnly = false,
}: MarchiaLogoProps) {
  const [theme] = useTheme();
  const isDark = variant === 'auto' ? theme === 'dark' : variant === 'dark';
  const ink = isDark ? 'text-[#F4F4F2]' : 'text-[#0D0E0D]';
  const emblemSize = compact ? 18 : 21;

  if (markOnly) {
    return (
      <span className="inline-flex items-center justify-center select-none" aria-label="MARCH|IA">
        <MarchiaEmblem size={emblemSize} variant={variant} />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-extrabold tracking-[0.06em] leading-none select-none ${
        compact ? 'text-[14px] sm:text-[15px]' : 'text-[16px] sm:text-[17px]'
      }`}
      aria-label="MARCH|IA"
    >
      <span className={ink}>MARCH</span>
      <MarchiaEmblem size={emblemSize} variant={variant} />
    </span>
  );
}
