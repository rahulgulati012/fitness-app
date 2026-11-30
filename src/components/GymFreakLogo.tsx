interface GymFreakLogoProps {
  className?: string;
}

export function GymFreakLogo({ className = 'w-8 h-8' }: GymFreakLogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="gf-neu-tile" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#272C37" />
          <stop offset="55%" stopColor="#1E2128" />
          <stop offset="100%" stopColor="#171A20" />
        </linearGradient>
        <linearGradient id="gf-neu-ring" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B8B" />
          <stop offset="50%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#2DD4BF" />
        </linearGradient>
        <linearGradient id="gf-neu-athlete" x1="20" y1="16" x2="44" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B8B" />
          <stop offset="52%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#2DD4BF" />
        </linearGradient>
        <linearGradient id="gf-neu-bar" x1="7" y1="16" x2="57" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B8B" />
          <stop offset="50%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#2DD4BF" />
        </linearGradient>
      </defs>

      {/* Rounded-square badge with Coral-Violet-Teal glow rim */}
      <rect
        width="64"
        height="64"
        rx="16"
        fill="url(#gf-neu-tile)"
        stroke="url(#gf-neu-ring)"
        strokeWidth="1.6"
        strokeOpacity="0.85"
      />
      <circle
        cx="32"
        cy="35"
        r="19"
        fill="#191C22"
        fillOpacity="0.75"
        stroke="url(#gf-neu-ring)"
        strokeOpacity="0.25"
        strokeWidth="0.9"
      />

      {/* Overhead Barbell */}
      <rect x="6.5" y="15" width="51" height="2.4" rx="1.2" fill="url(#gf-neu-bar)" />
      {/* Left Plates */}
      <rect x="8.2" y="11.2" width="2.8" height="10" rx="1.1" fill="#232730" stroke="#FF6B8B" strokeWidth="1" />
      <rect x="11.8" y="9" width="3.6" height="14.4" rx="1.4" fill="#191C22" stroke="#FF6B8B" strokeWidth="1.1" />
      <rect x="16" y="13.2" width="1.6" height="6" rx="0.8" fill="#FF6B8B" />
      {/* Right Plates */}
      <rect x="46.4" y="13.2" width="1.6" height="6" rx="0.8" fill="#2DD4BF" />
      <rect x="48.6" y="9" width="3.6" height="14.4" rx="1.4" fill="#191C22" stroke="#2DD4BF" strokeWidth="1.1" />
      <rect x="53" y="11.2" width="2.8" height="10" rx="1.1" fill="#232730" stroke="#2DD4BF" strokeWidth="1" />

      {/* Confident Female Athlete Silhouette */}
      {/* Flowing High Ponytail */}
      <path
        d="M35 22.5 C38.5 20.5, 42.2 21.5, 42.8 24.8 C43.2 26.6, 41.8 28.2, 40.3 29 C41 26.8, 39.8 25.3, 37.3 24.8 C36.1 24.5, 35.3 23.7, 35 22.5 Z"
        fill="#C084FC"
      />
      {/* Head */}
      <circle cx="32" cy="23.2" r="3.1" fill="#F1F5F9" />
      {/* Raised Arms Gripping Barbell */}
      <path
        d="M28.2 29 L22.8 23 L21.5 16.5"
        stroke="url(#gf-neu-athlete)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M35.8 29 L41.2 23 L42.5 16.5"
        stroke="url(#gf-neu-athlete)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="21.5" cy="16.2" r="1.5" fill="#F1F5F9" />
      <circle cx="42.5" cy="16.2" r="1.5" fill="#F1F5F9" />

      {/* Sculpted Torso */}
      <path
        d="M26.8 28 C26.8 26.8, 37.2 26.8, 37.2 28 L35.2 37 C34.8 38.4, 29.2 38.4, 28.8 37 Z"
        fill="url(#gf-neu-athlete)"
      />
      {/* Dynamic Athletic Squat/Press Stance Legs */}
      <path
        d="M28.8 36.8 C26.8 39.8, 25 43.5, 23.8 52.2 C23.5 53.8, 25.8 54.4, 26.8 52.8 L30.2 43.2 C31 41.5, 33 41.5, 33.8 43.2 L37.2 52.8 C38.2 54.4, 40.5 53.8, 40.2 52.2 C39 43.5, 37.2 39.8, 35.2 36.8 Z"
        fill="url(#gf-neu-athlete)"
      />
    </svg>
  );
}
