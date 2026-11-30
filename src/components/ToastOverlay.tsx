import { AnimatePresence, motion } from 'motion/react';
import { Bell, Flame, Sparkles, X, Zap } from 'lucide-react';
import type { ThemeTokens, ToastMessage } from '../types/kinetix';

interface ToastOverlayProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  theme: ThemeTokens;
}

export function ToastOverlay({ toasts, onDismiss, theme }: ToastOverlayProps) {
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
              className="pointer-events-auto neu-pill-float rounded-2xl p-3.5 flex items-start gap-3"
              style={{ boxShadow: `8px 8px 18px #14161B, -6px -6px 14px #2A2E38, 0 0 18px ${theme.glow}` }}
            >
              <div
                className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-[#F1F5F9]"
                style={{ background: theme.gradientCss }}
              >
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-[#F1F5F9] truncate">{toast.title}</p>
                <p className="text-xs text-[#94A3B8] leading-snug mt-0.5">{toast.body}</p>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss alert"
                className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9]"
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
