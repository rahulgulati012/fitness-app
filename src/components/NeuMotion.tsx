import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { GymFreakLogo } from './GymFreakLogo';

/**
 * Branded Opening Splash Screen (~1.4s on initial app load)
 * Full-screen #171923 backdrop, raised neumorphic circle with pulsing Sunset Neon ring,
 * Gym Freak icon emerging, and wordmark fading up cleanly.
 */
export function SplashScreen() {
  return (
    <motion.div
      key="gymfreak-splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[10050] bg-[#171923] flex flex-col items-center justify-center px-6 text-center select-none"
      aria-label="Gym Freak loading"
    >
      {/* Pulsing Sunset Neon Ambient Ring */}
      <div className="relative flex items-center justify-center">
        <motion.div
          aria-hidden="true"
          animate={{ scale: [0.96, 1.09, 0.96], opacity: [0.42, 0.85, 0.42] }}
          transition={{ duration: 1.35, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute w-40 h-40 rounded-full p-[3px]"
          style={{
            background: 'linear-gradient(135deg, #FFD15C 0%, #FF6B6B 50%, #FF3E8D 100%)',
            filter: 'blur(7px)',
          }}
        />
        <motion.div
          aria-hidden="true"
          animate={{ rotate: 360 }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
          className="absolute w-36 h-36 rounded-full"
          style={{
            background:
              'conic-gradient(from 0deg, #FFD15C, #FF6B6B, #FF3E8D, transparent 68%)',
            padding: '2.5px',
            WebkitMask:
              'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />

        {/* Raised Neumorphic Circle */}
        <motion.div
          initial={{ scale: 0.72, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 280, damping: 20 }}
          className="relative w-32 h-32 rounded-full neu-raised-sm flex items-center justify-center"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.14, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          >
            <GymFreakLogo className="w-20 h-20" />
          </motion.div>
        </motion.div>
      </div>

      {/* Wordmark Fade-Up */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.28, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="mt-7 space-y-1.5"
      >
        <h1 className="font-display text-3xl font-bold tracking-[0.06em] neu-text-gradient">
          GYM FREAK
        </h1>
        <p className="font-body text-xs font-medium tracking-wide text-[#7C829D]">
          Sculpted By Science. Driven By You.
        </p>
      </motion.div>
    </motion.div>
  );
}

/**
 * Sleek Dark Inset Progress Track with Sunset Neon Gradient Fill & Glowing Dot Thumb
 */
export function NeuProgressTrack({
  percent,
  heightClass = 'h-2.5',
}: {
  percent: number;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div
      className={`relative w-full ${heightClass} rounded-full neu-inset p-[2px] flex items-center`}
    >
      {clamped > 0 && (
        <div
          className="relative h-full rounded-full transition-all duration-300 flex items-center justify-end"
          style={{
            width: `${Math.max(4, clamped)}%`,
            background: 'linear-gradient(90deg, #FFD15C 0%, #FF6B6B 50%, #FF3E8D 100%)',
            boxShadow: '0 0 10px rgba(255, 62, 141, 0.4)',
          }}
        >
          <span
            aria-hidden="true"
            className="w-3 h-3 rounded-full shrink-0 translate-x-0.5 border border-[#F4F6FB]/80"
            style={{
              background: 'linear-gradient(135deg, #FFD15C 0%, #FF3E8D 100%)',
              boxShadow: '0 0 8px rgba(255, 62, 141, 0.75)',
            }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * Tactile Neumorphic Exercise Checkbox
 * Pops cleanly, fills with Sunset Neon gradient glow, and draws the checkmark SVG stroke in.
 */
interface NeuCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  sizeClass?: string;
}

export function NeuCheckbox({
  checked,
  onToggle,
  ariaLabel,
  sizeClass = 'w-11 h-11',
}: NeuCheckboxProps) {
  return (
    <motion.button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      whileTap={{ scale: 0.9 }}
      animate={checked ? { scale: [1, 1.12, 1] } : { scale: 1 }}
      transition={{ duration: 0.24, ease: [0.34, 1.56, 0.64, 1] }}
      aria-label={ariaLabel}
      aria-pressed={checked}
      className={`${sizeClass} shrink-0 rounded-2xl flex items-center justify-center transition-all ${
        checked ? 'neu-btn-primary' : 'neu-btn'
      }`}
      style={
        checked
          ? {
              background: 'linear-gradient(135deg, #FFD15C 0%, #FF6B6B 50%, #FF3E8D 100%)',
              boxShadow:
                '4px 4px 10px #0D0E14, -4px -4px 10px #252838, 0 0 18px rgba(255, 62, 141, 0.42)',
              border: '1px solid rgba(244, 246, 251, 0.28)',
            }
          : undefined
      }
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="w-4 h-4"
        aria-hidden="true"
      >
        {checked ? (
          <motion.path
            key="checked-path"
            d="M5 12.5L9.8 17.2L19 7.5"
            stroke="#F4F6FB"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          />
        ) : (
          <path
            d="M5 12.5L9.8 17.2L19 7.5"
            stroke="rgba(124, 130, 157, 0.45)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </motion.button>
  );
}

/**
 * Custom Neumorphic Animated Dumbbell & Ring Loader
 */
interface NeuDumbbellLoaderProps {
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

export function NeuDumbbellLoader({
  title = 'Syncing Athlete Profile',
  subtitle = 'Preparing your adaptive training split and recovery metrics...',
  compact = false,
}: NeuDumbbellLoaderProps) {
  if (compact) {
    return (
      <div className="inline-flex items-center gap-2.5">
        <div className="relative w-5 h-5 flex items-center justify-center">
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            className="w-5 h-5 rounded-full block"
            style={{
              background:
                'conic-gradient(from 0deg, #FFD15C, #FF6B6B, #FF3E8D, transparent 70%)',
              padding: '2px',
              WebkitMask:
                'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />
        </div>
        <span className="text-xs font-semibold text-[#F4F6FB]">{title}</span>
      </div>
    );
  }

  return (
    <div className="w-full space-y-5 flex flex-col items-center text-center">
      <div className="relative flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          className="w-20 h-20 rounded-full"
          style={{
            background:
              'conic-gradient(from 0deg, #FFD15C 0%, #FF6B6B 45%, #FF3E8D 80%, transparent 92%)',
            padding: '3px',
            WebkitMask:
              'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
          }}
        />
        <div className="absolute w-16 h-16 rounded-full neu-raised-sm flex items-center justify-center">
          <motion.svg
            viewBox="0 0 36 36"
            fill="none"
            className="w-8 h-8"
            animate={{ rotate: [-6, 6, -6] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="neu-db-grad" x1="4" y1="18" x2="32" y2="18" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFD15C" />
                <stop offset="50%" stopColor="#FF6B6B" />
                <stop offset="100%" stopColor="#FF3E8D" />
              </linearGradient>
            </defs>
            <rect x="4" y="16.2" width="28" height="3.6" rx="1.8" fill="url(#neu-db-grad)" />
            <rect x="5" y="11.5" width="3.5" height="13" rx="1.5" fill="#FFD15C" />
            <rect x="9.5" y="9" width="4" height="18" rx="1.6" fill="#FF6B6B" />
            <rect x="22.5" y="9" width="4" height="18" rx="1.6" fill="#FF6B6B" />
            <rect x="27.5" y="11.5" width="3.5" height="13" rx="1.5" fill="#FF3E8D" />
          </motion.svg>
        </div>
      </div>

      <div className="space-y-1">
        <p className="text-sm font-bold text-[#F4F6FB]">{title}</p>
        <p className="text-xs text-[#7C829D] max-w-[260px] mx-auto">{subtitle}</p>
      </div>
    </div>
  );
}

/**
 * Sleek Neumorphic Pulsing Skeleton Cards
 */
export function NeuSkeletonCards({ count = 2 }: { count?: number }) {
  return (
    <div className="w-full space-y-3" aria-hidden="true">
      {Array.from({ length: count }, (_, idx) => (
        <div key={idx} className="neu-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 rounded-full neu-skeleton shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-3 w-2/3 rounded-full neu-skeleton" />
                <div className="h-2.5 w-1/2 rounded-full neu-skeleton" />
              </div>
            </div>
            <div className="w-16 h-7 rounded-xl neu-skeleton shrink-0" />
          </div>
          <div className="h-2 w-full rounded-full neu-skeleton" />
        </div>
      ))}
    </div>
  );
}

/**
 * Staggered Card Container & Item (40ms delay per card)
 */
export function StaggerCard({
  index = 0,
  children,
  className = '',
}: {
  index?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.24,
        delay: Math.min(index, 10) * 0.04,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
