import { useState } from 'react';
import { Bell, Flame, X } from 'lucide-react';
import type { ThemeTokens, UserProfile } from '../types/kinetix';
import type { SupabaseConnectionStatus } from '../services/supabaseSync';
import { getShortGoalLabel, NEU_PALETTE } from '../services/theme';
import { AthleteAvatar } from './AthleteAvatar';
import { GymFreakLogo } from './GymFreakLogo';

interface TopBarProps {
  activeUser: UserProfile;
  theme: ThemeTokens;
  connectionStatus: SupabaseConnectionStatus;
  onMarkNotificationsRead: () => void;
}

export function TopBar({
  activeUser,
  connectionStatus,
  onMarkNotificationsRead,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const firstName = activeUser.name.trim().split(/\s+/)[0] || activeUser.name;
  const unreadCount = activeUser.notifications.filter((n) => !n.read).length;

  return (
    <>
      <header className="sticky top-0 z-40 px-4 py-2.5 bg-[#171923]/92 backdrop-blur-xl border-b border-white/[0.03]">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Gym Freak Athlete Icon + Brand + Cloud Synced + Goal */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              <div className="p-0.5 rounded-2xl neu-raised-sm">
                <GymFreakLogo className="w-9 h-9" />
              </div>
              <div className="absolute -bottom-1 -right-1 ring-2 ring-[#171923] rounded-full">
                <AthleteAvatar
                  name={activeUser.name}
                  avatarUrl={activeUser.avatarUrl}
                  gender={activeUser.gender}
                  sizeClass="w-4 h-4"
                  ring={false}
                />
              </div>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                <span className="font-display text-sm font-bold tracking-[0.06em] uppercase whitespace-nowrap neu-text-gradient">
                  GYM FREAK
                </span>
                <span className="text-[11px] font-medium text-[#7C829D] truncate">
                  · {firstName}
                </span>
                <button
                  type="button"
                  onClick={() => setStatusOpen((v) => !v)}
                  title={connectionStatus.detail}
                  aria-label={`Sync status: Cloud Synced. ${connectionStatus.detail}`}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold whitespace-nowrap neu-inset-sm text-[#F4F6FB]/85 active:scale-95 transition-transform"
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ background: NEU_PALETTE.primaryGradient }}
                  />
                  <span>Cloud Synced</span>
                </button>
              </div>
              <span className="inline-block text-[10px] font-semibold tracking-tight whitespace-nowrap px-2 py-0.5 rounded-full mt-0.5 neu-inset-sm text-[#FFD15C]">
                {getShortGoalLabel(activeUser.goal)}
              </span>
            </div>
          </div>

          {/* Right: Streak + Notification Bell */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="min-h-[38px] px-2.5 rounded-[14px] neu-btn flex items-center gap-1 text-xs font-bold font-stats whitespace-nowrap shrink-0"
              title="Active training streak"
            >
              <Flame className="w-3.5 h-3.5 text-[#FF6B6B]" />
              <span className="text-[#F4F6FB]">{activeUser.streakDays}d</span>
            </div>

            <button
              type="button"
              onClick={() => {
                const next = !notifOpen;
                setNotifOpen(next);
                if (next && unreadCount > 0) {
                  onMarkNotificationsRead();
                }
              }}
              aria-label="Notifications"
              className="relative min-w-[38px] min-h-[38px] rounded-[14px] neu-btn flex items-center justify-center text-[#F4F6FB]/85 shrink-0"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                  style={{
                    background: NEU_PALETTE.primaryGradient,
                    boxShadow: '0 0 6px rgba(255, 62, 141, 0.7)',
                  }}
                />
              )}
            </button>
          </div>
        </div>
        {statusOpen && (
          <div className="mt-2 px-3 py-2 rounded-xl neu-inset flex items-start justify-between gap-2 text-[11px] text-[#7C829D]">
            <span className="leading-snug">{connectionStatus.detail}</span>
            <button
              type="button"
              onClick={() => setStatusOpen(false)}
              aria-label="Dismiss sync status"
              className="text-[#7C829D] hover:text-[#F4F6FB] shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-[10000] bg-[#0B0C11]/78 backdrop-blur-sm flex justify-center items-start pt-16 px-4">
          <div className="w-full max-w-[398px] neu-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F4F6FB]">Athlete Alerts &amp; Hype</h3>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                aria-label="Close notifications"
                className="min-w-[36px] min-h-[36px] rounded-xl neu-btn flex items-center justify-center text-[#7C829D] hover:text-[#F4F6FB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeUser.notifications.length === 0 ? (
              <p className="text-xs text-[#7C829D] py-6 text-center">
                All caught up. Trigger smart pings in Profile to preview alerts.
              </p>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {activeUser.notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-3 rounded-2xl neu-inset space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#F4F6FB] truncate">{n.title}</p>
                      <span className="text-[10px] text-[#7C829D] whitespace-nowrap">
                        {n.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-[#7C829D] leading-relaxed">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
