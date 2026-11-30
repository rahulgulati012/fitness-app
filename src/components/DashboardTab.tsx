import { useState } from 'react';
import {
  ArrowRight,
  Droplets,
  Flame,
  Footprints,
  Moon,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { ThemeTokens, UserProfile } from '../types/kinetix';
import {
  calculateSleepTargetHours,
  calculateStepTarget,
  calculateWaterTargetMl,
  NEU_PALETTE,
} from '../services/theme';
import { getTodaySplitDayIndex } from '../services/db';
import { StaggerCard } from './NeuMotion';

interface DashboardTabProps {
  user: UserProfile;
  theme: ThemeTokens;
  todayDayIndex?: number;
  onUpdateWater: (deltaMl: number, reset?: boolean) => void;
  onUpdateSteps: (deltaSteps: number) => void;
  onUpdateSleep: (deltaHours: number) => void;
  onStartSession: (dayIndex: number) => void;
}

function CircularRing({
  percent,
  size = 82,
  strokeWidth = 7,
  primaryColor,
  secondaryColor,
  label,
  subLabel,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  primaryColor: string;
  secondaryColor: string;
  label: string;
  subLabel?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const gradId = `ring-${label.replace(/[^a-zA-Z0-9]/g, '')}-${size}`;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 rounded-full neu-inset-sm p-1"
      style={{ width: size + 8, height: size + 8 }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primaryColor} />
            <stop offset="100%" stopColor={secondaryColor} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#191C22"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-sm font-bold font-mono-tabular text-[#F1F5F9] leading-none">{label}</span>
        {subLabel && (
          <span className="text-[10px] text-[#94A3B8] font-medium mt-0.5 leading-none">{subLabel}</span>
        )}
      </div>
    </div>
  );
}

export function DashboardTab({
  user,
  theme,
  todayDayIndex,
  onUpdateWater,
  onUpdateSteps,
  onUpdateSleep,
  onStartSession,
}: DashboardTabProps) {
  const [quoteIdx, setQuoteIdx] = useState(0);

  const quotes = user.quotes.length > 0 ? user.quotes : [`Own today's standard, ${user.name}.`];
  const activeQuote = quotes[quoteIdx % quotes.length];

  const todayIdx = typeof todayDayIndex === 'number' ? todayDayIndex : getTodaySplitDayIndex();
  const todayWorkout = user.split[todayIdx] ?? user.split[0];
  const warmupDoneCount = todayWorkout.warmupDrills.filter((d) => d.completed).length;
  const warmupTotal = todayWorkout.warmupDrills.length;
  const warmupPrimed = warmupTotal > 0 && warmupDoneCount === warmupTotal;

  const waterTarget = calculateWaterTargetMl(user.metrics.weightKg);
  const waterPct = Math.round((user.dailyLog.waterMl / waterTarget) * 100);

  const stepTarget = calculateStepTarget(user.goal);
  const stepPct = Math.round((user.dailyLog.steps / stepTarget) * 100);
  const stepCalories = Math.round(user.dailyLog.steps * 0.042);

  const sleepTarget = calculateSleepTargetHours(user.gender);
  const sleepPct = Math.round((user.dailyLog.sleepHours / sleepTarget) * 100);

  // Readiness weighted from sleep (55%), hydration (25%), and steps (20%)
  const readiness = Math.min(
    99,
    Math.max(
      52,
      Math.round(
        Math.min(100, sleepPct) * 0.55 +
          Math.min(100, waterPct) * 0.25 +
          Math.min(100, stepPct) * 0.2
      )
    )
  );
  const readinessLabel = readiness >= 85 ? 'Optimal' : readiness >= 70 ? 'Primed' : 'Recovering';

  return (
    <div className="px-4 pt-4 pb-36 space-y-4">
      {/* Home Command Header + Hero Quote Card */}
      <StaggerCard index={0} className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h1 className="font-display text-xl font-extrabold text-[#F1F5F9]">Home</h1>
          <span className="neu-section-label font-semibold">Daily Log</span>
        </div>
        <section
          className="neu-raised rounded-3xl p-5 space-y-3 relative overflow-hidden"
          style={{
            boxShadow: `6px 6px 14px #14161B, -6px -6px 14px #2A2E38, 0 0 24px ${theme.glow}`,
          }}
        >
          <div
            aria-hidden="true"
            className="absolute top-0 left-5 right-5 h-[2px] rounded-full opacity-70"
            style={{ background: NEU_PALETTE.primaryGradient }}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-[#94A3B8] px-2.5 py-1 rounded-xl neu-inset-sm">
              {user.schedule.vibe}
            </span>
            <button
              type="button"
              onClick={() => setQuoteIdx((i) => (i + 1) % quotes.length)}
              className="min-h-[34px] px-3 rounded-xl neu-btn text-[11px] font-semibold text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Next Quote</span>
              <RefreshCw className="w-3 h-3" style={{ color: NEU_PALETTE.teal }} />
            </button>
          </div>
          <p className="text-base font-medium leading-relaxed text-[#F1F5F9]">
            &ldquo;{activeQuote}&rdquo;
          </p>
        </section>
      </StaggerCard>

      {/* 2. Today's Training Preview Card */}
      <StaggerCard index={1}>
        <section className="neu-raised rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="neu-section-label font-semibold">Today&apos;s Split</span>
                <span aria-hidden="true" className="text-[#7C8B9F] text-[10px]">·</span>
                <span className="text-[11px] font-stats font-semibold text-[#94A3B8]">
                  {todayWorkout.durationMin} min
                </span>
              </div>
              <h2 className="font-display text-lg font-extrabold text-[#F1F5F9] leading-snug">
                {todayWorkout.title}
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Focus: {todayWorkout.targetMuscle}
              </p>
            </div>

            <span
              className="px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 neu-inset-sm"
              style={{
                color: warmupPrimed || user.dailyLog.workoutCompleted ? NEU_PALETTE.teal : theme.secondary,
              }}
            >
              {todayWorkout.isRestDay
                ? user.dailyLog.workoutCompleted
                  ? 'Recovery Logged'
                  : warmupPrimed
                    ? 'Checklist Done'
                    : `Recovery ${warmupDoneCount}/${warmupTotal}`
                : user.dailyLog.workoutCompleted
                  ? 'Session Complete'
                  : warmupPrimed
                    ? 'Warm-Up Primed'
                    : `Warm-Up ${warmupDoneCount}/${warmupTotal}`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onStartSession(todayWorkout.dayIndex)}
            className="w-full min-h-[48px] rounded-2xl text-sm font-semibold text-[#F1F5F9] flex items-center justify-center gap-2 neu-btn-primary"
            style={{
              background: NEU_PALETTE.primaryGradient,
            }}
          >
            <span>
              {todayWorkout.isRestDay
                ? user.dailyLog.workoutCompleted
                  ? 'Review Recovery'
                  : 'Open Recovery Checklist'
                : user.dailyLog.workoutCompleted
                  ? 'Review Session'
                  : 'Start Session'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      </StaggerCard>

      {/* 3. Daily Bio-Recovery Bento Grid */}
      <div className="space-y-3">
        {/* Hydration Card (Full-width Bento) */}
        <StaggerCard index={2}>
          <section className="neu-raised rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <Droplets className="w-4 h-4" style={{ color: NEU_PALETTE.teal }} />
                  <h3 className="neu-section-label font-semibold">Daily Hydration</h3>
                </div>
                <p className="text-xl font-bold font-stats text-[#F1F5F9]">
                  {user.dailyLog.waterMl.toLocaleString()}{' '}
                  <span className="text-xs font-normal font-body text-[#94A3B8]">
                    / {waterTarget.toLocaleString()} ml
                  </span>
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  <span className="font-stats">{user.metrics.weightKg}</span> kg × <span className="font-stats">35</span> ml + <span className="font-stats">500</span> ml bonus
                </p>
              </div>

              <CircularRing
                percent={waterPct}
                size={84}
                strokeWidth={7}
                primaryColor={NEU_PALETTE.teal}
                secondaryColor={NEU_PALETTE.sky}
                label={`${Math.min(100, waterPct)}%`}
                subLabel="Hydrated"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onUpdateWater(250)}
                className="flex-1 min-h-[44px] rounded-2xl neu-btn text-xs font-semibold text-[#F1F5F9]"
              >
                +250ml Glass
              </button>
              <button
                type="button"
                onClick={() => onUpdateWater(500)}
                className="flex-1 min-h-[44px] rounded-2xl neu-btn text-xs font-semibold text-[#F1F5F9]"
              >
                +500ml Bottle
              </button>
              <button
                type="button"
                onClick={() => onUpdateWater(0, true)}
                aria-label="Reset hydration"
                className="min-w-[44px] min-h-[44px] rounded-2xl neu-btn flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </section>
        </StaggerCard>

        {/* Bottom 2-Column Bento: Steps + Sleep & Recovery */}
        <StaggerCard index={3} className="grid grid-cols-2 gap-3">
          {/* Step Counter Card */}
          <section className="neu-raised rounded-3xl p-4 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Footprints className="w-4 h-4" style={{ color: NEU_PALETTE.teal }} />
                <h3 className="text-xs font-semibold text-[#F1F5F9]">Daily Steps</h3>
              </div>
              <span className="text-[11px] font-mono-tabular text-[#94A3B8]">
                {stepCalories} kcal
              </span>
            </div>

            <div className="flex items-center justify-center py-1">
              <CircularRing
                percent={stepPct}
                size={80}
                strokeWidth={6.5}
                primaryColor={NEU_PALETTE.teal}
                secondaryColor={NEU_PALETTE.sky}
                label={user.dailyLog.steps.toLocaleString()}
                subLabel={`/ ${(stepTarget / 1000).toFixed(1)}k`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSteps(1000)}
                className="min-h-[40px] rounded-xl neu-btn text-[11px] font-semibold font-mono-tabular text-[#F1F5F9]"
              >
                +1,000
              </button>
              <button
                type="button"
                onClick={() => onUpdateSteps(2500)}
                className="min-h-[40px] rounded-xl neu-btn text-[11px] font-semibold font-mono-tabular text-[#F1F5F9]"
              >
                +2,500
              </button>
            </div>
          </section>

          {/* Sleep & Recovery Card */}
          <section className="neu-raised rounded-3xl p-4 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5">
                <Moon className="w-4 h-4" style={{ color: NEU_PALETTE.coral }} />
                <h3 className="text-xs font-semibold text-[#F1F5F9]">Recovery</h3>
              </div>
              <span
                className="text-[10px] font-semibold font-stats px-2 py-0.5 rounded-lg whitespace-nowrap neu-inset-sm"
                style={{ color: NEU_PALETTE.teal }}
              >
                {readiness}% {readinessLabel}
              </span>
            </div>

            <div className="text-center py-2 space-y-0.5 rounded-2xl neu-inset-sm">
              <p className="text-2xl font-bold font-stats text-[#F1F5F9]">
                {user.dailyLog.sleepHours.toFixed(1)}
                <span className="text-xs font-normal font-body text-[#94A3B8] ml-1">hrs</span>
              </p>
              <p className="text-[11px] text-[#94A3B8] leading-tight">
                Target: {sleepTarget.toFixed(1)}h{' '}
                {user.gender === 'female' ? 'Hormonal' : 'CNS'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSleep(-0.5)}
                className="min-h-[40px] rounded-xl neu-btn text-[11px] font-semibold font-mono-tabular text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                - 0.5h
              </button>
              <button
                type="button"
                onClick={() => onUpdateSleep(0.5)}
                className="min-h-[40px] rounded-xl neu-btn text-[11px] font-semibold font-mono-tabular text-[#F1F5F9]"
              >
                + 0.5h
              </button>
            </div>
          </section>
        </StaggerCard>

        {/* Recovery Readiness Strip */}
        <StaggerCard index={4}>
          <section className="neu-raised rounded-3xl px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Flame className="w-4 h-4" style={{ color: NEU_PALETTE.coral }} />
              <span className="text-xs font-medium text-[#F1F5F9]">
                {user.gender === 'female'
                  ? 'Hormonal Recovery Readiness'
                  : 'CNS Recovery Readiness'}
              </span>
            </div>
            <span
              className="text-xs font-bold font-mono-tabular px-2.5 py-1 rounded-xl neu-inset-sm"
              style={{ color: NEU_PALETTE.teal }}
            >
              {readiness}% {readinessLabel}
            </span>
          </section>
        </StaggerCard>
      </div>
    </div>
  );
}
