import { motion } from 'motion/react';
import { BarChart3, Dumbbell, Home, User, Users } from 'lucide-react';
import type { TabKey, ThemeTokens } from '../types/kinetix';

interface BottomNavProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  theme: ThemeTokens;
}

const NAV_ITEMS: { key: TabKey; label: string; Icon: typeof Home }[] = [
  { key: 'home', label: 'Home', Icon: Home },
  { key: 'workout', label: 'Workout', Icon: Dumbbell },
  { key: 'progress', label: 'Progress', Icon: BarChart3 },
  { key: 'squad', label: 'Squad', Icon: Users },
  { key: 'profile', label: 'Profile', Icon: User },
];

export function BottomNav({ activeTab, onSelectTab, theme }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-12 left-3 right-3 z-[9999] max-w-[406px] mx-auto neu-pill-float rounded-3xl px-1.5 py-1.5"
      style={{
        bottom: 'calc(3rem + env(safe-area-inset-bottom))',
      }}
    >
      <div className="grid grid-cols-5 items-center gap-1">
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectTab(key)}
              className="relative min-h-[50px] rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-transform duration-150 active:scale-[0.96]"
            >
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute inset-0 rounded-2xl pointer-events-none neu-inset"
                  style={{
                    borderColor: 'rgba(192, 132, 252, 0.25)',
                    boxShadow:
                      'inset 4px 4px 8px #14161B, inset -4px -4px 8px #2A2E38, 0 0 14px rgba(255, 107, 139, 0.16)',
                  }}
                />
              )}
              <Icon
                className="w-[18px] h-[18px] relative z-10 transition-colors duration-150"
                style={{ color: isActive ? theme.primary : '#94A3B8' }}
              />
              <span
                className="text-[10px] font-semibold tracking-tight relative z-10 whitespace-nowrap transition-colors duration-150"
                style={{ color: isActive ? '#F1F5F9' : '#94A3B8' }}
              >
                {label}
              </span>
              {isActive && (
                <motion.span
                  layoutId="bottom-nav-active-dot"
                  transition={{ type: 'spring', stiffness: 460, damping: 30 }}
                  className="w-3.5 h-[3px] rounded-full relative z-10 mt-0.5"
                  style={{
                    background: 'linear-gradient(90deg, #FF6B8B 0%, #C084FC 50%, #2DD4BF 100%)',
                    boxShadow: '0 0 8px rgba(45, 212, 191, 0.5)',
                  }}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
