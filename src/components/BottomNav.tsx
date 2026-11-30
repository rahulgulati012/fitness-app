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

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-12 left-3 right-3 z-[9999] max-w-[406px] mx-auto neu-pill-float rounded-[22px] p-2"
      style={{
        bottom: 'calc(3rem + env(safe-area-inset-bottom))',
      }}
    >
      {/* Hidden SVG gradient definition for active squircle icon tint */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <linearGradient id="nav-sunset-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFD15C" />
            <stop offset="50%" stopColor="#FF6B6B" />
            <stop offset="100%" stopColor="#FF3E8D" />
          </linearGradient>
        </defs>
      </svg>

      <div className="grid grid-cols-5 place-items-center gap-2 px-1">
        {NAV_ITEMS.map(({ key, label, Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectTab(key)}
              aria-label={label}
              title={label}
              aria-current={isActive ? 'page' : undefined}
              className={`w-12 h-12 rounded-[14px] flex items-center justify-center transition-all duration-150 active:scale-[0.96] shrink-0 ${
                isActive ? 'neu-nav-squircle-active' : 'neu-btn'
              }`}
            >
              <Icon
                className="w-5 h-5 relative z-10 transition-all duration-150"
                strokeWidth={1.9}
                style={
                  isActive
                    ? { stroke: 'url(#nav-sunset-stroke)' }
                    : { color: '#7C829D' }
                }
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
