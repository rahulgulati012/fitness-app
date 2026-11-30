import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Lock, Mail, UserPlus } from 'lucide-react';
import { NEU_PALETTE, UNIVERSAL_THEME } from '../services/theme';
import { GymFreakLogo } from './GymFreakLogo';
import { NeuDumbbellLoader, StaggerCard } from './NeuMotion';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  onEmailSignIn: (email: string, password: string) => Promise<string | undefined>;
  onStartOnboarding: (prefill?: { email?: string; password?: string }) => void;
}

export function AuthScreen({
  onEmailSignIn,
  onStartOnboarding,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'signin' | 'create'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const theme = UNIVERSAL_THEME;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'create') {
      onStartOnboarding({
        email: email.trim() || undefined,
        password: password || undefined,
      });
      return;
    }

    if (!email.trim()) {
      setError('Enter your athlete email or create a new profile below.');
      return;
    }

    setSubmitting(true);
    try {
      const err = await onEmailSignIn(email, password);
      if (err) setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-5 pt-8 pb-8 relative overflow-hidden bg-[#171923]">
      {/* Subtle Sunset Neon Ambient Aura */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.16, 0.28, 0.16], scale: [1, 1.05, 1] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-28 left-1/2 -translate-x-1/2 w-[360px] h-[360px] rounded-full blur-[100px] pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(255,209,92,0.28) 0%, rgba(255,107,107,0.22) 50%, rgba(255,62,141,0.18) 100%)',
        }}
      />

      <div className="relative z-10 space-y-6">
        {/* Hero Header */}
        <StaggerCard index={0} className="flex flex-col items-center text-center pt-2">
          <div
            className="w-20 h-20 rounded-[22px] neu-card flex items-center justify-center mb-4 p-2"
            style={{
              boxShadow:
                '8px 8px 18px #0D0E14, -6px -6px 16px #252838, 0 0 24px rgba(255, 62, 141, 0.18)',
            }}
          >
            <GymFreakLogo className="w-14 h-14" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-[0.06em] neu-text-gradient">GYM FREAK</h1>
          <p className="font-body text-sm text-[#7C829D] mt-1.5 font-medium max-w-[280px] text-balance">
            Sculpted By Science. Driven By You.
          </p>
        </StaggerCard>

        {/* Sign In / Create Account Card */}
        <StaggerCard index={1}>
          <section className="neu-card p-5 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl neu-inset">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  mode === 'signin'
                    ? 'neu-raised-sm text-[#F4F6FB]'
                    : 'text-[#7C829D] hover:text-[#F4F6FB]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('create');
                  setError(null);
                }}
                className={`min-h-[40px] rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  mode === 'create'
                    ? 'neu-raised-sm text-[#F4F6FB]'
                    : 'text-[#7C829D] hover:text-[#F4F6FB]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="relative">
                <Mail className="w-4 h-4 text-[#7C829D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'signin' ? 'athlete@gymfreak.fit' : 'athlete@domain.com'}
                  autoComplete="email"
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl text-sm neu-input"
                />
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-[#7C829D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 characters)"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-2xl text-sm neu-input"
                />
              </div>

              {error && <p className="text-xs text-[#FF6B6B] leading-relaxed px-1">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-2xl text-sm font-semibold text-[#F4F6FB] flex items-center justify-center gap-2 neu-btn-primary disabled:opacity-70"
                style={{
                  background: NEU_PALETTE.primaryGradient,
                }}
              >
                {submitting ? (
                  <NeuDumbbellLoader compact title="Signing In..." />
                ) : (
                  <>
                    <span>
                      {mode === 'signin'
                        ? 'Enter Command Center'
                        : 'Continue to Athlete Setup'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            <div className="pt-2 border-t border-white/[0.04]">
              <button
                type="button"
                onClick={() => onStartOnboarding()}
                className="w-full min-h-[46px] rounded-2xl neu-btn text-xs font-semibold text-[#F4F6FB] flex items-center justify-center gap-2"
              >
                <UserPlus className="w-4 h-4 text-[#FFD15C]" />
                <span>Create New Athlete Profile</span>
              </button>
            </div>
          </section>
        </StaggerCard>
      </div>

      {/* Footer PWA Install */}
      <div className="relative z-10 pt-6 flex flex-col items-center gap-2.5">
        <PWAInstallButton theme={theme} compact />
      </div>
    </div>
  );
}
