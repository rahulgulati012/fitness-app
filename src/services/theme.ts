import type { Gender, ThemeTokens } from '../types/kinetix';

export const NEU_PALETTE = {
  baseBg: '#171923',
  surface: '#1B1D29',
  inset: '#14161F',
  textPrimary: '#F4F6FB',
  textSecondary: '#7C829D',
  yellow: '#FFD15C',
  coral: '#FF6B6B',
  pink: '#FF3E8D',
  // Aliases kept for backwards compatibility across existing imports
  magenta: '#FF3E8D',
  teal: '#FFD15C',
  sky: '#FF6B6B',
  primaryGradient: 'linear-gradient(135deg, #FFD15C 0%, #FF6B6B 50%, #FF3E8D 100%)',
  progressGradient: 'linear-gradient(90deg, #FFD15C 0%, #FF6B6B 50%, #FF3E8D 100%)',
  checkboxGradient: 'linear-gradient(135deg, #FFD15C 0%, #FF6B6B 50%, #FF3E8D 100%)',
} as const;

export const SUNSET_NEON_THEME: ThemeTokens = {
  mode: 'universal',
  primary: '#FF6B6B',
  secondary: '#FF3E8D',
  glow: 'rgba(255, 62, 141, 0.32)',
  softBg: 'rgba(255, 62, 141, 0.12)',
  borderAccent: 'rgba(255, 107, 107, 0.35)',
  gradientCss: 'linear-gradient(135deg, #FFD15C 0%, #FF6B6B 50%, #FF3E8D 100%)',
  badgeText: '#FFD15C',
};

export const UNIVERSAL_THEME: ThemeTokens = SUNSET_NEON_THEME;

export const FEMALE_THEME: ThemeTokens = {
  ...SUNSET_NEON_THEME,
  mode: 'female',
};

export const MALE_THEME: ThemeTokens = {
  ...SUNSET_NEON_THEME,
  mode: 'male',
};

export function resolveTheme(gender?: Gender | null): ThemeTokens {
  if (gender === 'female') return FEMALE_THEME;
  if (gender === 'male') return MALE_THEME;
  return UNIVERSAL_THEME;
}

export function applyThemeCssVars(theme: ThemeTokens): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--k-primary', theme.primary);
  root.style.setProperty('--k-secondary', theme.secondary);
  root.style.setProperty('--k-glow', theme.glow);
}

export function getShortGoalLabel(goal: string): string {
  switch (goal) {
    case 'Hourglass & Glute Sculpt':
      return 'Hourglass Sculpt';
    case 'Athletic & Toned':
      return 'Athletic Toned';
    case 'Lean & Petite Sculpt':
      return 'Petite Sculpt';
    case 'V-Taper Aesthetic':
      return 'V-Taper';
    case 'Hypertrophy & Mass':
      return 'Mass & Volume';
    case 'Athletic Shred':
      return 'Athletic Shred';
    default:
      return goal;
  }
}

export function calculateWaterTargetMl(weightKg: number): number {
  return Math.round(weightKg * 35 + 500);
}

export function calculateStepTarget(goal: string): number {
  if (goal === 'Lean & Petite Sculpt' || goal === 'Athletic Shred') return 10500;
  if (goal === 'V-Taper Aesthetic' || goal === 'Athletic & Toned') return 9500;
  return 9500;
}

export function calculateSleepTargetHours(gender: Gender): number {
  return gender === 'female' ? 8.5 : 8.0;
}

export function calculateBmi(heightCm: number, weightKg: number): number {
  if (heightCm <= 0) return 0;
  const m = heightCm / 100;
  return Number((weightKg / (m * m)).toFixed(1));
}
