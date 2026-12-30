import { cva, type VariantProps } from 'class-variance-authority';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import * as React from 'react';
import { signInWithGoogle, signUpWithNeonAuth } from '@/auth';
import { MarchiaLogo } from '@/components/MarchiaLogo';
import { cn } from '@/lib/utils';

const glassButtonVariants = cva(
  'glass-button cursor-pointer select-none font-medium text-[13.5px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-55',
  {
    variants: {
      variant: {
        default: 'glass-button text-foreground',
        primary: 'glass-button-primary text-primary-foreground',
        ghost: 'bg-transparent backdrop-blur-none text-muted-foreground hover:text-foreground',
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
            'inline-flex items-center justify-center rounded-full px-3 py-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50',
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
      className={cn('pointer-events-none fixed inset-0 overflow-hidden -z-10', className)}
      style={{ backgroundColor: 'var(--background)' }}
    >
      <div
        className="absolute -top-36 -left-24 h-[420px] w-[420px] rounded-full blur-3xl opacity-45"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--color-primary) 26%, transparent) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute top-1/4 -right-28 h-[380px] w-[380px] rounded-full blur-3xl opacity-50"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--color-secondary) 28%, transparent) 0%, transparent 70%)',
        }}
      />
      <div
        className="absolute -bottom-32 left-1/3 h-[400px] w-[460px] rounded-full blur-3xl opacity-40"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--color-chart-5) 22%, transparent) 0%, transparent 72%)',
        }}
      />
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, color-mix(in srgb, var(--color-primary) 16%, transparent) 1px, transparent 0)',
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

type SignUpStep = 'email' | 'password' | 'confirmPassword' | 'details' | 'success';

const STEP_LABELS: Record<Exclude<SignUpStep, 'success'>, string> = {
  email: 'E-mail',
  password: 'Mot de passe',
  confirmPassword: 'Confirmation',
  details: 'Entreprise',
};

const STEP_ORDER: Array<Exclude<SignUpStep, 'success'>> = [
  'email',
  'password',
  'confirmPassword',
  'details',
];

export interface AuthComponentProps {
  onComplete?: (data: {
    email: string;
    companyName: string;
    phone: string;
  }) => Promise<void> | void;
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
  const [companyName, setCompanyName] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [consent, setConsent] = React.useState(true);

  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const currentStepIndex = step === 'success' ? STEP_ORDER.length : STEP_ORDER.indexOf(step);

  async function handleGoogleSignUp() {
    setGoogleLoading(true);
    setErrorMsg(null);
    try {
      await signInWithGoogle('/assistant');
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
      setErrorMsg('Veuillez saisir une adresse e-mail professionnelle valide.');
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

  function handleConfirmNext(e: React.FormEvent) {
    e.preventDefault();
    if (confirmPassword !== password) {
      setErrorMsg('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setErrorMsg(null);
    setStep('details');
  }

  async function handleFinalSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consent) {
      setErrorMsg('Veuillez accepter la politique de confidentialité (Loi n° 09-08).');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      await signUpWithNeonAuth(email.trim(), password, companyName.trim());
      setStep('success');
      try {
        confetti({
          particleCount: 75,
          spread: 68,
          origin: { y: 0.6 },
          colors: ['#1A4B84', '#FACC15', '#059669', '#0EA5E9'],
        });
      } catch {
        // Confetti is decorative only
      }

      if (onComplete) {
        await new Promise((resolve) => setTimeout(resolve, 650));
        await onComplete({
          email: email.trim(),
          companyName: companyName.trim(),
          phone: phone.trim(),
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Impossible de finaliser l'inscription. Réessayez."
      );
      setStep('details');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full text-foreground flex flex-col justify-between overflow-x-hidden">
      <GradientBackground />

      <header className="relative z-10 px-4 sm:px-8 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={onNavigateHome}
          className="flex items-center focus:outline-none"
        >
          <MarchiaLogo variant="light" />
        </button>
        {onNavigateAssistant && (
          <button
            type="button"
            onClick={onNavigateAssistant}
            className="text-[13px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Assistant IA →
          </button>
        )}
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-[440px] rounded-3xl bg-card/80 backdrop-blur-xl border border-border/90 shadow-[0_18px_50px_rgba(15,23,42,0.08)] p-6 sm:p-8 flex flex-col gap-5">
          {/* Header */}
          <div className="flex flex-col items-center text-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-[11.5px] font-medium text-accent-foreground border border-primary/15">
              <ShieldCheck className="w-3.5 h-3.5" />
              Veille Marchés Publics Maroc
            </span>
            <h1 className="mt-1 text-[23px] font-semibold tracking-tight text-foreground">
              Commencez avec Marchia
            </h1>
            <p className="text-[13.5px] text-muted-foreground leading-relaxed">
              Créez votre compte PME et configurez votre veille en 4 étapes rapides.
            </p>
          </div>

          {/* Stepper Indicator */}
          {step !== 'success' && (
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
                          ? 'bg-primary'
                          : active
                          ? 'bg-primary/75'
                          : 'bg-secondary'
                      )}
                    />
                    <span
                      className={cn(
                        'text-[11px] font-medium transition-colors',
                        active || done ? 'text-foreground' : 'text-muted-foreground'
                      )}
                    >
                      {STEP_LABELS[key]}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Selected email pill for steps 2-4 */}
          {step !== 'email' && step !== 'success' && email && (
            <div className="flex items-center justify-between gap-2 rounded-full bg-secondary/90 border border-border px-3.5 py-1.5 text-[12.5px]">
              <span className="truncate text-foreground font-medium" dir="ltr">
                {email}
              </span>
              <button
                type="button"
                onClick={() => {
                  setErrorMsg(null);
                  setStep('email');
                }}
                className="shrink-0 text-[12px] font-medium text-primary hover:underline"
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

                <div className="relative flex items-center justify-center">
                  <div className="w-full border-t border-border" />
                  <span className="bg-card/85 px-3 text-[12px] text-muted-foreground whitespace-nowrap rounded-full">
                    ou par e-mail
                  </span>
                  <div className="w-full border-t border-border" />
                </div>

                <form onSubmit={handleEmailNext} className="flex flex-col gap-3">
                  <label htmlFor="glass-signup-email" className="text-[12.5px] font-medium text-foreground ps-1">
                    Adresse e-mail professionnelle
                  </label>
                  <div className="glass-input-wrap">
                    <div className="glass-input h-12 px-3.5 gap-2.5">
                      <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                      <input
                        id="glass-signup-email"
                        type="email"
                        required
                        autoFocus
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nom@entreprise.ma"
                        dir="ltr"
                        className="min-w-0 flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                      />
                      <GlassButton
                        type="submit"
                        variant="primary"
                        size="icon"
                        aria-label="Continuer avec cet e-mail"
                      >
                        <ArrowRight className="w-4 h-4" />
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
                <label htmlFor="glass-signup-password" className="text-[12.5px] font-medium text-foreground ps-1">
                  Choisissez votre mot de passe
                </label>
                <div className="glass-input-wrap">
                  <div className="glass-input h-12 px-3.5 gap-2">
                    <Lock className="w-4 h-4 text-muted-foreground shrink-0" />
                    <input
                      id="glass-signup-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoFocus
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 caractères"
                      className="min-w-0 flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Masquer' : 'Afficher'}
                      className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <GlassButton
                      type="submit"
                      variant="primary"
                      size="icon"
                      aria-label="Continuer"
                    >
                      <ArrowRight className="w-4 h-4" />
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
                  <span className="text-[11.5px] text-muted-foreground">6 caractères minimum</span>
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
                onSubmit={handleConfirmNext}
                className="flex flex-col gap-3.5"
              >
                <label htmlFor="glass-signup-confirm" className="text-[12.5px] font-medium text-foreground ps-1">
                  Confirmez votre mot de passe
                </label>
                <div className="glass-input-wrap">
                  <div className="glass-input h-12 px-3.5 gap-2">
                    <Lock className="w-4 h-4 text-muted-foreground shrink-0" />
                    <input
                      id="glass-signup-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      autoFocus
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ressaisissez votre mot de passe"
                      className="min-w-0 flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={showConfirmPassword ? 'Masquer' : 'Afficher'}
                      className="p-1.5 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                    <GlassButton
                      type="submit"
                      variant="primary"
                      size="icon"
                      aria-label="Continuer"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </GlassButton>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <GlassButton
                    variant="ghost"
                    onClick={() => {
                      setErrorMsg(null);
                      setStep('password');
                    }}
                    className="gap-1.5 ps-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Retour</span>
                  </GlassButton>
                </div>
              </motion.form>
            )}

            {step === 'details' && (
              <motion.form
                key="step-details"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                onSubmit={handleFinalSubmit}
                className="flex flex-col gap-3.5"
              >
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="glass-signup-company" className="text-[12.5px] font-medium text-foreground ps-1">
                    Raison sociale <span className="text-muted-foreground font-normal">(optionnel)</span>
                  </label>
                  <div className="glass-input-wrap">
                    <div className="glass-input h-11 px-3.5 gap-2.5">
                      <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                      <input
                        id="glass-signup-company"
                        type="text"
                        autoFocus
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ex : Atlas Travaux SARL"
                        className="min-w-0 flex-1 bg-transparent text-[13.5px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="glass-signup-phone" className="text-[12.5px] font-medium text-foreground ps-1">
                    Téléphone WhatsApp <span className="text-muted-foreground font-normal">(optionnel)</span>
                  </label>
                  <div className="glass-input-wrap">
                    <div className="glass-input h-11 px-3.5 gap-2.5">
                      <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                      <input
                        id="glass-signup-phone"
                        type="tel"
                        dir="ltr"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+212 6 12 34 56 78"
                        className="min-w-0 flex-1 bg-transparent text-[13.5px] text-foreground placeholder:text-muted-foreground focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 pt-1 px-1">
                  <input
                    id="glass-consent-0908"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 rounded border-input text-primary focus:ring-ring"
                  />
                  <label
                    htmlFor="glass-consent-0908"
                    className="text-[12px] text-muted-foreground leading-snug cursor-pointer"
                  >
                    J&apos;accepte la{' '}
                    <button
                      type="button"
                      onClick={onNavigatePrivacy}
                      className="text-primary underline hover:opacity-80"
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
                      setStep('confirmPassword');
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
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Création du compte...</span>
                      </>
                    ) : (
                      <>
                        <span>Créer mon compte</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </GlassButton>
                </div>
              </motion.form>
            )}

            {step === 'success' && (
              <motion.div
                key="step-success"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className="py-4 flex flex-col items-center text-center gap-3"
              >
                <div className="w-12 h-12 rounded-full bg-success-container text-on-success-container flex items-center justify-center border border-success/20">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="text-[17px] font-semibold text-foreground">
                    Bienvenue sur Marchia !
                  </h2>
                  <p className="text-[13px] text-muted-foreground">
                    Compte créé avec succès. Préparation de votre configuration personnalisée...
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {errorMsg && (
            <p className="text-[12.5px] font-medium text-destructive text-center px-2" role="alert">
              {errorMsg}
            </p>
          )}

          {step !== 'success' && onSwitchToLogin && (
            <div className="pt-2 border-t border-border/80 text-center">
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-[13px] text-muted-foreground hover:text-foreground transition-colors"
              >
                Déjà inscrit ?{' '}
                <span className="font-semibold text-primary hover:underline">Se connecter</span>
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="relative z-10 py-5 px-4 text-center text-[12px] text-muted-foreground flex flex-wrap items-center justify-center gap-4">
        {onNavigatePrivacy && (
          <button type="button" onClick={onNavigatePrivacy} className="hover:text-foreground transition-colors">
            Confidentialité (Loi n° 09-08)
          </button>
        )}
        {onNavigatePrivacy && onNavigateHome && <span>·</span>}
        {onNavigateHome && (
          <button type="button" onClick={onNavigateHome} className="hover:text-foreground transition-colors">
            Retour à l&apos;accueil
          </button>
        )}
      </footer>
    </div>
  );
}
