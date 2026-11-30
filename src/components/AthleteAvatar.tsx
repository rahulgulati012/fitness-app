import { useState, type ReactNode } from 'react';
import type { Gender } from '../types/kinetix';
import { NEU_PALETTE } from '../services/theme';

interface AthleteAvatarProps {
  name: string;
  avatarUrl: string;
  gender: Gender;
  sizeClass?: string;
  ring?: boolean;
  badge?: ReactNode;
}

export function AthleteAvatar({
  name,
  avatarUrl,
  sizeClass = 'w-10 h-10',
  ring = true,
  badge,
}: AthleteAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`rounded-full flex items-center justify-center ${
          ring ? 'p-[3px] neu-raised-sm' : ''
        }`}
      >
        <div
          className={`${sizeClass} rounded-full overflow-hidden shrink-0 flex items-center justify-center relative bg-[#14161F]`}
          style={
            ring
              ? {
                  boxShadow:
                    'inset 2px 2px 5px #0B0C11, inset -2px -2px 5px #222534',
                }
              : undefined
          }
        >
          {!failed && avatarUrl ? (
            <img
              src={avatarUrl}
              alt={`${name} athletic portrait`}
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <span
              className="text-xs font-bold tracking-wide"
              style={{
                background: NEU_PALETTE.primaryGradient,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {initials || 'GF'}
            </span>
          )}
        </div>
      </div>

      {badge && (
        <span
          className="absolute -top-1 -right-1 z-10 min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center text-[10px] font-bold text-[#F4F6FB] border border-[#171923]"
          style={{
            background: NEU_PALETTE.primaryGradient,
            boxShadow: '0 0 10px rgba(255, 62, 141, 0.48)',
          }}
        >
          {badge}
        </span>
      )}
    </div>
  );
}
