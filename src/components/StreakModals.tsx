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
          className="fixed inset-0 z-[10010] flex items-center justify-center bg-black/82 backdrop-blur-md p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="missed-day-title"
        >
          <motion.div
            initial={{ scale: 0.9, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, y: 14, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="w-full max-w-[372px] rounded-3xl bg-[#12141C] border border-white/15 p-6 text-center space-y-5 shadow-2xl relative overflow-hidden"
            style={{
              boxShadow: `0 22px 54px rgba(0,0,0,0.85), 0 0 42px ${theme.glow}`,
            }}
          >
            {/* Ambient radial glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full blur-3xl opacity-30"
              style={{ background: theme.gradientCss }}
            />

            <div className="relative flex justify-center">
              <motion.div
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-16 h-16 rounded-2xl flex items-center justify-center text-white border border-white/20"
                style={{
                  background: theme.gradientCss,
                  boxShadow: `0 0 30px ${theme.glow}`,
                }}
              >
                <RotateCcw className="w-7 h-7" />
              </motion.div>
            </div>

            <div className="relative space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-[10px] font-bold uppercase tracking-wider text-white/75">
                <span>Streak Reset · 0 Days</span>
              </div>
              <h2 id="missed-day-title" className="text-xl font-extrabold text-white tracking-tight">
                Clean Slate Protocol
              </h2>
              <p className="text-xs sm:text-[13px] text-white/80 leading-relaxed">
                You missed yesterday&mdash;don&apos;t miss twice. Your streak reset to{' '}
                <span className="font-bold text-white">0</span>, but today is a clean slate. Lock
                in for <span className="font-bold text-white">{todayDayName}</span>.
              </p>
            </div>

            <div className="relative grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-[#1A1D28]/90 border border-white/10">
                <p className="text-[10px] text-white/50 uppercase tracking-wide">Missed</p>
                <p className="text-xs font-bold text-rose-300 mt-0.5">{missedDayName}</p>
              </div>
              <div className="p-3 rounded-2xl bg-[#1A1D28]/90 border border-white/10">
                <p className="text-[10px] text-white/50 uppercase tracking-wide">Locked In For</p>
                <p
                  className="text-xs font-bold mt-0.5"
                  style={{ color: theme.secondary }}
                >
                  {todayDayName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="relative w-full min-h-[52px] rounded-2xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
              style={{
                background: theme.gradientCss,
                boxShadow: `0 10px 28px ${theme.glow}`,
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
  { x: -120, y: -90, delay: 0.05, size: 7, color: '#FF8C42' },
  { x: 115, y: -85, delay: 0.1, size: 8, color: '#FB7185' },
  { x: -95, y: 40, delay: 0.14, size: 6, color: '#FBBF24' },
  { x: 100, y: 48, delay: 0.08, size: 7, color: '#F43F5E' },
  { x: -48, y: -120, delay: 0.12, size: 6, color: '#F59E0B' },
  { x: 52, y: -118, delay: 0.16, size: 8, color: '#FB923C' },
  { x: -135, y: -15, delay: 0.2, size: 5, color: '#FDE047' },
  { x: 132, y: -18, delay: 0.18, size: 6, color: '#F472B6' },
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
          className="fixed inset-0 z-[10020] flex items-center justify-center bg-black/86 backdrop-blur-md p-5"
          role="dialog"
          aria-modal="true"
          aria-labelledby="streak-milestone-title"
        >
          <motion.div
            initial={{ scale: 0.84, y: 24, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 16, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 290, damping: 22 }}
            className="w-full max-w-[380px] rounded-[28px] bg-[#10121A] border border-amber-400/35 p-6 text-center space-y-5 shadow-2xl relative overflow-hidden"
            style={{
              boxShadow: `0 24px 64px rgba(0,0,0,0.9), 0 0 56px rgba(255, 115, 36, 0.34), 0 0 36px ${theme.glow}`,
            }}
          >
            {/* Glowing fire aura */}
            <motion.div
              aria-hidden="true"
              animate={{ opacity: [0.35, 0.65, 0.35], scale: [0.96, 1.06, 0.96] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,140,66,0.65) 0%, rgba(244,63,94,0.38) 55%, transparent 75%)',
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
                className="w-20 h-20 rounded-3xl flex items-center justify-center text-white border border-amber-300/45"
                style={{
                  background: 'linear-gradient(135deg, #FF7A18 0%, #F43F5E 100%)',
                  boxShadow: '0 0 38px rgba(255, 122, 24, 0.55)',
                }}
              >
                <Flame className="w-10 h-10 fill-amber-200/40" />
              </motion.div>
            </div>

            {/* Giant Streak Display */}
            <div className="relative space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-[10px] font-bold uppercase tracking-widest text-amber-200">
                <Sparkles className="w-3 h-3" />
                <span>Momentum Unlocked</span>
              </div>

              <h2
                id="streak-milestone-title"
                className="text-3xl font-black tracking-tight text-white leading-none"
                style={{
                  textShadow: '0 0 24px rgba(255, 140, 66, 0.55)',
                }}
              >
                🔥 {headline}
              </h2>

              <p className="text-sm text-white/85 leading-relaxed px-1">{message}</p>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="relative w-full min-h-[54px] rounded-2xl text-sm font-extrabold text-white flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
              style={{
                background: 'linear-gradient(135deg, #FF7A18 0%, #F43F5E 100%)',
                boxShadow: '0 12px 30px rgba(255, 122, 24, 0.4)',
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
