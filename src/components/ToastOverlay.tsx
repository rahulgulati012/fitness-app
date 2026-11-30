import { AnimatePresence, motion } from 'motion/react';
import { Bell, Flame, Sparkles, X, Zap } from 'lucide-react';
import type { ThemeTokens, ToastMessage } from '../types/kinetix';
import { NEU_PALETTE } from '../services/theme';

interface ToastOverlayProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  theme: ThemeTokens;
}

export function ToastOverlay({ toasts, onDismiss }: ToastOverlayProps) {
  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[406px] z-[10001] pointer-events-none flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.category === 'hype'
              ? Zap
              : toast.category === 'alert'
                ? Bell
                : toast.category === 'success'
                  ? Flame
                  : Sparkles;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto neu-pill-float rounded-[20px] p-3.5 flex items-start gap-3"
              style={{ boxShadow: '8px 8px 18px #0D0E14, -6px -6px 14px #252838, 0 0 18px rgba(255, 62, 141, 0.22)' }}
            >
              <div
                className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-[#F4F6FB]"
                style={{ background: NEU_PALETTE.primaryGradient }}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#F4F6FB] truncate">{toast.title}</p>
                <p className="text-xs text-[#7C829D] leading-snug mt-0.5">{toast.body}</p>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss alert"
                className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-[#7C829D] hover:text-[#F4F6FB]"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
