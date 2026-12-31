import { cva, type VariantProps } from 'class-variance-authority';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import * as React from 'react';
import { signInWithGoogle, signUpWithNeonAuth } from '@/auth';
import { MarchiaLogo } from '@/components/MarchiaLogo';
import { cn } from '@/lib/utils';

const glassButtonVariants = cva(
  'glass-button cursor-pointer select-none font-medium text-[13.5px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]/60 disabled:pointer-events-none disabled:opacity-55',
  {
    variants: {
      variant: {
        default: 'glass-button text-[#F4F4F2]',
        primary: 'glass-button-primary text-[#0D0E0D] font-semibold',
        ghost: 'bg-transparent backdrop-blur-none text-[#8F9490] hover:text-[#F4F4F2]',
      },
      size: {
        default: 'h-11 px-5',
        sm: 'h-9 px-3.5 text-[12.5px]',
        icon: 'h-9 w-9 p-0',
        full: 'h-11 w-full px-5',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface GlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof glassButtonVariants> {
  wrapClassName?: string;
}

export const GlassButton = React.forwardRef<HTMLButtonElement, GlassButtonProps>(
  ({ className, wrapClassName, variant, size, children, type = 'button', ...props }, ref) => {
    if (variant === 'ghost') {
      return (
        <button
          ref={ref}
          type={type}
          className={cn(
            'inline-flex items-center justify-center rounded-full px-3 py-1.5 text-[13px] font-medium text-[#8F9490] hover:text-[#F4F4F2] transition-colors disabled:opacity-50',
            className
          )}
          {...props}
        >
          {children}
        </button>
      );
    }

    return (
      <div className={cn('glass-button-wrap', size === 'full' && 'w-full', wrapClassName)}>
        <button
          ref={ref}
          type={type}
          className={cn(glassButtonVariants({ variant, size }), className)}
          {...props}
        >
          {children}
        </button>
      </div>
    );
  }
);
GlassButton.displayName = 'GlassButton';

export function GradientBackground({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('pointer-events-none fixed inset-0 overflow-hidden -z-10 bg-[#0D0E0D]', className)}
    >
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          <radialGradient id="marchia-blob-forest-tl" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1B3028" stopOpacity="0.68" />
            <stop offset="65%" stopColor="#1B3028" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0D0E0D" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="marchia-blob-gold-tr" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FACC15" stopOpacity="0.11" />
            <stop offset="55%" stopColor="#1B3028" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0D0E0D" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="marchia-blob-forest-bc" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#1B3028" stopOpacity="0.54" />
            <stop offset="70%" stopColor="#1B3028" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#0D0E0D" stopOpacity="0" />
          </radialGradient>
          <filter id="marchia-blob-blur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="72" />
          </filter>
        </defs>
        <g filter="url(#marchia-blob-blur)">
          <ellipse cx="260" cy="140" rx="440" ry="340" fill="url(#marchia-blob-forest-tl)" />
          <ellipse cx="1180" cy="280" rx="380" ry="310" fill="url(#marchia-blob-gold-tr)" />
          <ellipse cx="720" cy="820" rx="520" ry="320" fill="url(#marchia-blob-forest-bc)" />
        </g>
      </svg>
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255, 255, 255, 0.14) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.96H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.63H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.37l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l4 3.09c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

type SignUpStep = 'email' | 'password' | 'confirmPassword';

const STEP_LABELS: Record<SignUpStep, string> = {
  email: 'E-mail',
  password: 'Mot de passe',
  confirmPassword: 'Confirmation',
};

const STEP_ORDER: SignUpStep[] = ['email', 'password', 'confirmPassword'];

export interface AuthComponentProps {
  onComplete?: (data: { email: string }) => Promise<void> | void;
  onSwitchToLogin?: () => void;
  onNavigateHome?: () => void;
  onNavigatePrivacy?: () => void;
  onNavigateAssistant?: () => void;
}

export function AuthComponent({
  onComplete,
  onSwitchToLogin,
  onNavigateHome,
  onNavigatePrivacy,
  onNavigateAssistant,
}: AuthComponentProps) {
  const [step, setStep] = React.useState<SignUpStep>('email');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [consent, setConsent] = React.useState(true);

  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const currentStepIndex = STEP_ORDER.indexOf(step);

  async function handleGoogleSignUp() {
    setGoogleLoading(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle('/login');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Connexion Google indisponible — vérifiez la configuration OAuth.'
      );
      setGoogleLoading(false);
    }
  }

  function handleEmailNext(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setErrorMsg('Veuillez saisir une adresse e-mail valide.');
      return;
    }
    setErrorMsg(null);
    setStep('password');
  }

  function handlePasswordNext(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 6) {
      setErrorMsg('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    setErrorMsg(null);
    setStep('confirmPassword');
  }

  async function handleFinalSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (confirmPassword !== password) {
      setErrorMsg('Les deux mots de passe ne correspondent pas.');
      return;
    }
    if (!consent) {
      setErrorMsg('Veuillez accepter la politique de confidentialité (Loi n° 09-08).');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await signUpWithNeonAuth(email.trim(), password, '');
      if (onComplete) {
        await onComplete({ email: email.trim() });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Impossible de créer le compte. Réessayez."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full bg-[#0D0E0D] text-[#F4F4F2] flex flex-col justify-between overflow-x-hidden">
      <GradientBackground />

      <header className="relative z-10 px-4 sm:px-8 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center focus:outline-none"
        >
          <MarchiaLogo variant="dark" />
        </button>
        {onNavigateAssistant && (
          <button
            type="button"
            onClick={onNavigateAssistant}
            className="text-[13px] font-medium text-[#8F9490] hover:text-[#F4F4F2] transition-colors"
          >
            Assistant IA →
          </button>
        )}
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[440px] rounded-3xl bg-[rgba(255,255,255,0.04)] backdrop-blur-xl border border-white/10 shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-5 sm:p-8 flex flex-col gap-5">
          {/* Header */}
          <div className="flex flex-col items-center text-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B3028]/70 px-3 py-1 text-[11.5px] font-medium text-[#F4F4F2] border border-[#1B3028]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FACC15]" />
              Veille Marchés Publics Maroc
            </span>
            <h1 className="mt-1 text-[23px] font-semibold tracking-tight text-[#F4F4F2]">
              Commencez avec Marchia
            </h1>
            <p className="text-[13.5px] text-[#8F9490] leading-relaxed">
              Créez votre compte en 3 étapes puis personnalisez votre veille.
            </p>
          </div>

          {/* Stepper Indicator */}
          <div className="flex items-center justify-between gap-1.5 px-1" aria-label="Progression">
            {STEP_ORDER.map((key, idx) => {
              const done = idx < currentStepIndex;
              const active = idx === currentStepIndex;
              return (
                <div key={key} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className={cn(
                      'h-1.5 w-full rounded-full transition-all duration-300',
                      done
                        ? 'bg-[#FACC15]'
                        : active
                        ? 'bg-[#FACC15]/80 shadow-[0_0_10px_rgba(250,204,21,0.35)]'
                        : 'bg-white/10'
                    )}
                  />
                  <span
                    className={cn(
                      'text-[11px] font-medium transition-colors',
                      active || done ? 'text-[#F4F4F2]' : 'text-[#8F9490]'
                    )}
                  >
                    {STEP_LABELS[key]}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Selected email pill for steps 2-3 */}
          {step !== 'email' && email && (
            <div className="flex items-center justify-between gap-2 rounded-full bg-[rgba(255,255,255,0.04)] border border-white/10 px-3.5 py-1.5 text-[12.5px]">
              <span className="truncate text-[#F4F4F2] font-medium" dir="ltr">
                {email}
              </span>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep('email');
                }}
                className="shrink-0 text-[12px] font-medium text-[#FACC15] hover:underline"
              >
                Modifier
              </button>
            </div>
          )}

          {/* Stepped Forms */}
          <AnimatePresence mode="wait">
            {step === 'email' && (
              <motion.div
                key="step-email"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col gap-4"
              >
                <GlassButton
                  size="full"
                  disabled={googleLoading || submitting}
                  onClick={handleGoogleSignUp}
                  className="gap-2.5"
                >
                  <GoogleMark />
                  <span>
                    {googleLoading ? 'Redirection vers Google...' : 'Continuer avec Google'}
                  </span>
                </GlassButton>

                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-[12px] text-[#8F9490] whitespace-nowrap">
                    ou par e-mail
                  </span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                <form onSubmit={handleEmailNext} className="flex flex-col gap-3">
                  <label htmlFor="glass-signup-email" className="text-[12.5px] font-medium text-[#F4F4F2] ps-1">
                    Adresse e-mail
                  </label>
                  <div className="glass-input-wrap">
                    <div className="glass-input h-12 px-3.5 gap-2.5">
                      <Mail className="w-4 h-4 text-[#8F9490] shrink-0" />
                      <input
                        id="glass-signup-email"
                        type="email"
                        required
                        autoFocus
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nom@entreprise.ma"
                        dir="ltr"
                        className="min-w-0 flex-1 bg-transparent text-[14px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:outline-none"
                      />
                      <GlassButton
                        type="submit"
                        variant="primary"
                        size="icon"
                        aria-label="Continuer avec cet e-mail"
                      >
                        <ArrowRight className="w-4 h-4 text-[#0D0E0D]" />
                      </GlassButton>
                    </div>
                  </div>
                </form>
              </motion.div>
            )}

            {step === 'password' && (
              <motion.form
                key="step-password"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                onSubmit={handlePasswordNext}
                className="flex flex-col gap-3.5"
              >
                <label htmlFor="glass-signup-password" className="text-[12.5px] font-medium text-[#F4F4F2] ps-1">
                  Choisissez votre mot de passe
                </label>
                <div className="glass-input-wrap">
                  <div className="glass-input h-12 px-3.5 gap-2">
                    <Lock className="w-4 h-4 text-[#8F9490] shrink-0" />
                    <input
                      id="glass-signup-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoFocus
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 caractères"
                      className="min-w-0 flex-1 bg-transparent text-[14px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Masquer' : 'Afficher'}
                      className="p-1.5 text-[#8F9490] hover:text-[#F4F4F2] transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <GlassButton
                      type="submit"
                      variant="primary"
                      size="icon"
                      aria-label="Continuer"
                    >
                      <ArrowRight className="w-4 h-4 text-[#0D0E0D]" />
                    </GlassButton>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <GlassButton
                    variant="ghost"
                    onClick={() => {
                      setErrorMsg(null);
                      setStep('email');
                    }}
                    className="gap-1.5 ps-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Retour</span>
                  </GlassButton>
                  <span className="text-[11.5px] text-[#8F9490]">6 caractères minimum</span>
                </div>
              </motion.form>
            )}

            {step === 'confirmPassword' && (
              <motion.form
                key="step-confirm"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleFinalSignUp}
                className="flex flex-col gap-3.5"
              >
                <label htmlFor="glass-signup-confirm" className="text-[12.5px] font-medium text-[#F4F4F2] ps-1">
                  Confirmez votre mot de passe
                </label>
                <div className="glass-input-wrap">
                  <div className="glass-input h-12 px-3.5 gap-2">
                    <Lock className="w-4 h-4 text-[#8F9490] shrink-0" />
                    <input
                      id="glass-signup-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      autoFocus
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ressaisissez votre mot de passe"
                      className="min-w-0 flex-1 bg-transparent text-[14px] text-[#F4F4F2] placeholder:text-[#8F9490] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Masquer' : 'Afficher'}
                      className="p-1.5 text-[#8F9490] hover:text-[#F4F4F2] transition-colors"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 pt-1 px-1">
                  <input
                    id="glass-consent-0908"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 rounded border-white/20 bg-white/5 accent-[#FACC15] text-[#FACC15] focus:ring-[#FACC15]"
                  />
                  <label
                    htmlFor="glass-consent-0908"
                    className="text-[12px] text-[#8F9490] leading-snug cursor-pointer"
                  >
                    J&apos;accepte la{' '}
                    <button
                      type="button"
                      onClick={onNavigatePrivacy}
                      className="text-[#FACC15] underline hover:text-[#FDE047]"
                    >
                      politique de confidentialité (Loi n° 09-08)
                    </button>
                    .
                  </label>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
                  <GlassButton
                    variant="ghost"
                    disabled={submitting}
                    onClick={() => {
                      setErrorMsg(null);
                      setStep('password');
                    }}
                    className="gap-1.5 ps-0 shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Retour</span>
                  </GlassButton>
                  <GlassButton
                    type="submit"
                    variant="primary"
                    size="full"
                    disabled={submitting}
                    className="gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#0D0E0D]" />
                        <span>Création du compte...</span>
                      </>
                    ) : (
                      <>
                        <span>Créer mon compte</span>
                        <ArrowRight className="w-4 h-4 text-[#0D0E0D]" />
                      </>
                    )}
                  </GlassButton>
                </div>
              </motion.form>
            )}
          </AnimatePresence>

          {errorMsg && (
            <p className="text-[12.5px] font-medium text-[#F87171] text-center px-2" role="alert">
              {errorMsg}
            </p>
          )}

          {onSwitchToLogin && (
            <div className="pt-2 border-t border-white/10 text-center">
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-[13px] text-[#8F9490] hover:text-[#F4F4F2] transition-colors"
              >
                Déjà inscrit ?{' '}
                <span className="font-semibold text-[#FACC15] hover:underline">Se connecter</span>
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 py-5 px-4 text-center text-[12px] text-[#8F9490] flex flex-wrap items-center justify-center gap-4">
        {onNavigatePrivacy && (
          <button type="button" onClick={onNavigatePrivacy} className="hover:text-[#F4F4F2] transition-colors">
            Confidentialité (Loi n° 09-08)
          </button>
        )}
        {onNavigatePrivacy && onNavigateHome && <span>·</span>}
        {onNavigateHome && (
          <button type="button" onClick={onNavigateHome} className="hover:text-[#F4F4F2] transition-colors">
            Retour à l&apos;accueil
          </button>
        )}
      </footer>
    </div>
  );
}
