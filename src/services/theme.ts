import type { Gender, ThemeTokens } from '../types/kinetix';

export const NEU_PALETTE = {
  baseBg: '#1E2128',
  surface: '#232730',
  inset: '#191C22',
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  coral: '#FF6B8B',
  magenta: '#C084FC',
  teal: '#2DD4BF',
  sky: '#38BDF8',
  primaryGradient: 'linear-gradient(135deg, #FF6B8B 0%, #C084FC 100%)',
  progressGradient: 'linear-gradient(135deg, #2DD4BF 0%, #38BDF8 100%)',
  checkboxGradient: 'linear-gradient(135deg, #FF6B8B 0%, #C084FC 52%, #2DD4BF 100%)',
} as const;

export const UNIVERSAL_THEME: ThemeTokens = {
  mode: 'universal',
  primary: '#FF6B8B',
  secondary: '#C084FC',
  glow: 'rgba(255, 107, 139, 0.25)',
  softBg: 'rgba(255, 107, 139, 0.12)',
  borderAccent: 'rgba(192, 132, 252, 0.35)',
  gradientCss: 'linear-gradient(135deg, #FF6B8B 0%, #C084FC 100%)',
  badgeText: '#C084FC',
};

export const FEMALE_THEME: ThemeTokens = {
  mode: 'female',
  primary: '#FF6B8B',
  secondary: '#C084FC',
  glow: 'rgba(255, 107, 139, 0.25)',
  softBg: 'rgba(255, 107, 139, 0.13)',
  borderAccent: 'rgba(192, 132, 252, 0.35)',
  gradientCss: 'linear-gradient(135deg, #FF6B8B 0%, #C084FC 100%)',
  badgeText: '#C084FC',
};

export const MALE_THEME: ThemeTokens = {
  mode: 'male',
  primary: '#2DD4BF',
  secondary: '#38BDF8',
  glow: 'rgba(45, 212, 191, 0.24)',
  softBg: 'rgba(45, 212, 191, 0.13)',
  borderAccent: 'rgba(56, 189, 248, 0.35)',
  gradientCss: 'linear-gradient(135deg, #2DD4BF 0%, #38BDF8 100%)',
  badgeText: '#38BDF8',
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
