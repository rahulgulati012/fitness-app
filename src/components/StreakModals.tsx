import { AnimatePresence, motion } from 'motion/react';
import { Flame, RotateCcw, Sparkles, Zap } from 'lucide-react';
import type { ThemeTokens } from '../types/kinetix';
import { getStreakMilestoneCopy } from '../services/dateStreakEngine';

interface MissedDayModalProps {
  open: boolean;
  todayDayName: string;
  missedDayName: string;
  theme: ThemeTokens;
  onDismiss: () => void;
}

export function MissedDayModal({
  open,
  todayDayName,
  missedDayName,
  theme,
  onDismiss,
}: MissedDayModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[10010] flex items-center justify-center bg-[#14161B]/82 backdrop-blur-md p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="missed-day-title"
        >
          <motion.div
            initial={{ scale: 0.9, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="w-full max-w-[372px] rounded-3xl neu-raised p-6 text-center space-y-5 relative overflow-hidden"
            style={{
              boxShadow: `10px 10px 24px #14161B, -8px -8px 20px #2A2E38, 0 0 36px ${theme.glow}`,
            }}
          >
            {/* Ambient radial glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full blur-3xl opacity-25"
              style={{ background: theme.gradientCss }}
            />

            <div className="relative flex justify-center">
              <motion.div
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-[#F1F5F9] neu-btn-primary"
                style={{
                  background: theme.gradientCss,
                }}
              >
                <RotateCcw className="w-7 h-7" />
              </motion.div>
            </div>

            <div className="relative space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg neu-inset-sm text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                <span>Streak Reset · 0 Days</span>
              </div>
              <h2 id="missed-day-title" className="text-xl font-extrabold text-[#F1F5F9] tracking-tight">
                Clean Slate Protocol
              </h2>
              <p className="text-xs sm:text-[13px] text-[#94A3B8] leading-relaxed">
                You missed yesterday&mdash;don&apos;t miss twice. Your streak reset to{' '}
                <span className="font-bold text-[#F1F5F9]">0</span>, but today is a clean slate. Lock
                in for <span className="font-bold text-[#F1F5F9]">{todayDayName}</span>.
              </p>
            </div>

            <div className="relative grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl neu-inset-sm">
                <p className="text-[10px] text-[#94A3B8] uppercase tracking-wide">Missed</p>
                <p className="text-xs font-bold text-[#FF6B8B] mt-0.5">{missedDayName}</p>
              </div>
              <div className="p-3 rounded-2xl neu-inset-sm">
                <p className="text-[10px] text-[#94A3B8] uppercase tracking-wide">Locked In For</p>
                <p className="text-xs font-bold text-[#2DD4BF] mt-0.5">
                  {todayDayName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="relative w-full min-h-[52px] rounded-2xl text-sm font-bold text-[#F1F5F9] flex items-center justify-center gap-2 neu-btn-primary"
              style={{
                background: theme.gradientCss,
              }}
            >
              <Zap className="w-4 h-4" />
              <span>Let&apos;s Go</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface StreakMilestoneModalProps {
  open: boolean;
  streakDays: number;
  theme: ThemeTokens;
  onDismiss: () => void;
}

const CONFETTI_PARTICLES = [
  { x: -120, y: -90, delay: 0.05, size: 7, color: '#FF6B8B' },
  { x: 115, y: -85, delay: 0.1, size: 8, color: '#C084FC' },
  { x: -95, y: 40, delay: 0.14, size: 6, color: '#2DD4BF' },
  { x: 100, y: 48, delay: 0.08, size: 7, color: '#38BDF8' },
  { x: -48, y: -120, delay: 0.12, size: 6, color: '#FF6B8B' },
  { x: 52, y: -118, delay: 0.16, size: 8, color: '#2DD4BF' },
  { x: -135, y: -15, delay: 0.2, size: 5, color: '#C084FC' },
  { x: 132, y: -18, delay: 0.18, size: 6, color: '#38BDF8' },
];

export function StreakMilestoneModal({
  open,
  streakDays,
  theme,
  onDismiss,
}: StreakMilestoneModalProps) {
  const { headline, message } = getStreakMilestoneCopy(streakDays);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[10020] flex items-center justify-center bg-[#14161B]/85 backdrop-blur-md p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="streak-milestone-title"
        >
          <motion.div
            initial={{ scale: 0.84, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 16, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 290, damping: 22 }}
            className="w-full max-w-[380px] rounded-[28px] neu-raised p-6 text-center space-y-5 relative overflow-hidden"
            style={{
              boxShadow: `10px 10px 26px #14161B, -8px -8px 22px #2A2E38, 0 0 42px ${theme.glow}`,
            }}
          >
            {/* Glowing Coral/Magenta/Teal aura */}
            <motion.div
              aria-hidden="true"
              animate={{ opacity: [0.28, 0.52, 0.28], scale: [0.96, 1.06, 0.96] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,107,139,0.5) 0%, rgba(192,132,252,0.32) 55%, transparent 75%)',
              }}
            />

            {/* Confetti particles */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
              {CONFETTI_PARTICLES.map((p, idx) => (
                <motion.span
                  key={idx}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 0.95 }}
                  animate={{
                    x: p.x,
                    y: p.y,
                    scale: [0, 1.25, 0.85],
                    opacity: [0, 1, 0],
                    rotate: [0, 120, 240],
                  }}
                  transition={{
                    duration: 1.4,
                    delay: p.delay,
                    repeat: Infinity,
                    repeatDelay: 1.8,
                    ease: 'easeOut',
                  }}
                  className="absolute rounded-sm"
                  style={{
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.color,
                    boxShadow: `0 0 10px ${p.color}`,
                  }}
                />
              ))}
            </div>

            {/* Pulsing Fire Emblem */}
            <div className="relative flex justify-center pt-1">
              <motion.div
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                className="w-20 h-20 rounded-3xl flex items-center justify-center text-[#F1F5F9] neu-btn-primary"
                style={{
                  background: 'linear-gradient(135deg, #FF6B8B 0%, #C084FC 100%)',
                }}
              >
                <Flame className="w-10 h-10" />
              </motion.div>
            </div>

            {/* Giant Streak Display */}
            <div className="relative space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg neu-inset-sm text-[10px] font-bold uppercase tracking-widest text-[#2DD4BF]">
                <Sparkles className="w-3 h-3" />
                <span>Momentum Unlocked</span>
              </div>

              <h2
                id="streak-milestone-title"
                className="text-3xl font-black tracking-tight text-[#F1F5F9] leading-none"
              >
                🔥 {headline}
              </h2>

              <p className="text-sm text-[#94A3B8] leading-relaxed px-1">{message}</p>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="relative w-full min-h-[54px] rounded-2xl text-sm font-extrabold text-[#F1F5F9] flex items-center justify-center gap-2 neu-btn-primary"
              style={{
                background: 'linear-gradient(135deg, #FF6B8B 0%, #C084FC 100%)',
              }}
            >
              <Flame className="w-4 h-4" />
              <span>Keep Crushing It</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
