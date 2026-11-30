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
import { NeuProgressTrack, StaggerCard } from './NeuMotion';

interface DashboardTabProps {
  user: UserProfile;
  theme: ThemeTokens;
  todayDayIndex?: number;
  onUpdateWater: (deltaMl: number, reset?: boolean) => void;
  onUpdateSteps: (deltaSteps: number) => void;
  onUpdateSleep: (deltaHours: number) => void;
  onStartSession: (dayIndex: number) => void;
}

function HeroWorkoutGauge({
  percent,
  streakDays,
  isRestDay,
}: {
  percent: number;
  streakDays: number;
  isRestDay: boolean;
}) {
  const size = 166;
  const strokeWidth = 12;
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center py-1">
      {/* Large Raised Circular Neumorphic Dial */}
      <div
        className="relative rounded-full flex items-center justify-center p-3"
        style={{
          width: size + 26,
          height: size + 26,
          background: 'linear-gradient(145deg, #1E202D, #171923)',
          boxShadow: '10px 10px 22px #0D0E14, -8px -8px 20px #252838',
          border: '1px solid rgba(255, 255, 255, 0.03)',
        }}
      >
        <div
          className="relative rounded-full flex items-center justify-center neu-inset"
          style={{ width: size + 4, height: size + 4 }}
        >
          <svg
            width={size}
            height={size}
            className="-rotate-90 overflow-visible"
            aria-hidden="true"
            style={{
              filter: 'drop-shadow(0 0 10px rgba(255, 62, 141, 0.45))',
            }}
          >
            <defs>
              <linearGradient id="hero-sunset-gauge" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFD15C" />
                <stop offset="50%" stopColor="#FF6B6B" />
                <stop offset="100%" stopColor="#FF3E8D" />
              </linearGradient>
            </defs>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#14161F"
              strokeWidth={strokeWidth}
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="url(#hero-sunset-gauge)"
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className="transition-all duration-700 ease-out"
            />
          </svg>

          {/* Center Dial Readout */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
            <span className="neu-section-label font-semibold">
              {isRestDay ? 'Recovery' : 'Today'}
            </span>
            <span className="font-stats text-4xl font-bold text-[#F4F6FB] leading-none mt-1">
              {clamped}%
            </span>
            <span className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full neu-raised-sm text-[10px] font-bold font-stats text-[#FFD15C]">
              <Flame className="w-3 h-3 text-[#FF6B6B]" />
              {streakDays}d Streak
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function CircularRing({
  percent,
  size = 78,
  strokeWidth = 7,
  label,
  subLabel,
  idSuffix,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  label: string;
  subLabel?: string;
  idSuffix: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;
  const gradId = `ring-sunset-${idSuffix}-${size}`;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 rounded-full neu-inset-sm p-1"
      style={{ width: size + 8, height: size + 8 }}
    >
      <svg
        width={size}
        height={size}
        className="-rotate-90 overflow-visible"
        aria-hidden="true"
        style={{ filter: 'drop-shadow(0 0 6px rgba(255, 62, 141, 0.32))' }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFD15C" />
            <stop offset="50%" stopColor="#FF6B6B" />
            <stop offset="100%" stopColor="#FF3E8D" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#14161F"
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
        <span className="text-sm font-bold font-stats text-[#F4F6FB] leading-none">{label}</span>
        {subLabel && (
          <span className="text-[10px] text-[#7C829D] font-medium mt-0.5 leading-none">{subLabel}</span>
        )}
      </div>
    </div>
  );
}

export function DashboardTab({
  user,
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

  const warmupTotal = todayWorkout.warmupDrills.length;
  const warmupDoneCount = todayWorkout.warmupDrills.filter((d) => d.completed).length;
  const warmupPrimed = warmupTotal > 0 && warmupDoneCount === warmupTotal;

  const totalSets = todayWorkout.isRestDay
    ? 0
    : todayWorkout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const completedSets = todayWorkout.isRestDay
    ? 0
    : todayWorkout.exercises.reduce(
        (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
        0
      );
  const cardioUnits = !todayWorkout.isRestDay && todayWorkout.cardioFinisher ? 1 : 0;
  const cardioDone =
    !todayWorkout.isRestDay && todayWorkout.cardioFinisher?.completed ? 1 : 0;

  const totalUnits = warmupTotal + totalSets + cardioUnits;
  const completedUnits = warmupDoneCount + completedSets + cardioDone;
  const workoutCompletionPct =
    user.dailyLog.workoutCompleted || todayWorkout.completedToday
      ? 100
      : totalUnits > 0
        ? Math.round((completedUnits / totalUnits) * 100)
        : 0;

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
      {/* 1. Home Header + Hero Circular Progress Gauge + Today's Split */}
      <StaggerCard index={0} className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h1 className="font-display text-xl font-bold text-[#F4F6FB]">Home</h1>
          <span className="neu-section-label font-semibold">Daily Log</span>
        </div>

        <section className="neu-card p-5 space-y-5 relative overflow-hidden">
          <HeroWorkoutGauge
            percent={workoutCompletionPct}
            streakDays={user.streakDays}
            isRestDay={todayWorkout.isRestDay}
          />

          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="neu-section-label font-semibold">Today&apos;s Split</span>
                <span aria-hidden="true" className="text-[#7C829D] text-[10px]">·</span>
                <span className="text-[11px] font-stats font-semibold text-[#7C829D]">
                  {todayWorkout.durationMin} min
                </span>
              </div>
              <h2 className="font-display text-[22px] font-bold leading-[1.25] text-[#F4F6FB]">
                {todayWorkout.title}
              </h2>
              <p className="text-xs text-[#7C829D]">
                Focus: {todayWorkout.targetMuscle}
              </p>
            </div>

            <span className="px-2.5 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 neu-inset-sm text-[#FFD15C]">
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
            className="w-full min-h-[48px] rounded-2xl text-sm font-semibold text-[#F4F6FB] flex items-center justify-center gap-2 neu-btn-primary"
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

      {/* 2. Mindset / Quote Card */}
      <StaggerCard index={1}>
        <section className="neu-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="neu-section-label font-semibold px-2.5 py-1 rounded-xl neu-inset-sm">
              {user.schedule.vibe}
            </span>
            <button
              type="button"
              onClick={() => setQuoteIdx((i) => (i + 1) % quotes.length)}
              className="min-h-[34px] px-3 rounded-xl neu-btn text-[11px] font-semibold text-[#F4F6FB] flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Next Quote</span>
              <RefreshCw className="w-3 h-3 text-[#FFD15C]" />
            </button>
          </div>
          <p className="text-base font-medium leading-relaxed text-[#F4F6FB]">
            &ldquo;{activeQuote}&rdquo;
          </p>
        </section>
      </StaggerCard>

      {/* 3. Daily Bio-Recovery Bento Grid */}
      <div className="space-y-3">
        {/* Hydration Card */}
        <StaggerCard index={2}>
          <section className="neu-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full neu-inset-sm flex items-center justify-center shrink-0">
                    <Droplets className="w-3.5 h-3.5 text-[#FFD15C]" />
                  </div>
                  <h3 className="neu-section-label font-semibold">Daily Hydration</h3>
                </div>
                <p className="text-xl font-bold font-stats text-[#F4F6FB]">
                  {user.dailyLog.waterMl.toLocaleString()}{' '}
                  <span className="text-xs font-normal font-body text-[#7C829D]">
                    / {waterTarget.toLocaleString()} ml
                  </span>
                </p>
                <p className="text-[11px] text-[#7C829D]">
                  <span className="font-stats">{user.metrics.weightKg}</span> kg × <span className="font-stats">35</span> ml + <span className="font-stats">500</span> ml bonus
                </p>
              </div>

              <CircularRing
                percent={waterPct}
                size={82}
                strokeWidth={7}
                label={`${Math.min(100, waterPct)}%`}
                subLabel="Hydrated"
                idSuffix="water"
              />
            </div>

            <NeuProgressTrack percent={waterPct} heightClass="h-3" />

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onUpdateWater(250)}
                className="flex-1 min-h-[44px] rounded-2xl neu-btn text-xs font-semibold text-[#F4F6FB]"
              >
                +250ml Glass
              </button>
              <button
                type="button"
                onClick={() => onUpdateWater(500)}
                className="flex-1 min-h-[44px] rounded-2xl neu-btn text-xs font-semibold text-[#F4F6FB]"
              >
                +500ml Bottle
              </button>
              <button
                type="button"
                onClick={() => onUpdateWater(0, true)}
                aria-label="Reset hydration"
                className="min-w-[44px] min-h-[44px] rounded-2xl neu-btn flex items-center justify-center text-[#7C829D] hover:text-[#F4F6FB]"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </section>
        </StaggerCard>

        {/* Bottom 2-Column Bento: Steps + Sleep & Recovery */}
        <StaggerCard index={3} className="grid grid-cols-2 gap-3">
          {/* Step Counter Card */}
          <section className="neu-card p-4 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Footprints className="w-4 h-4 text-[#FF6B6B]" />
                <h3 className="text-xs font-semibold text-[#F4F6FB]">Daily Steps</h3>
              </div>
              <span className="text-[11px] font-stats text-[#7C829D]">
                {stepCalories} kcal
              </span>
            </div>

            <div className="flex items-center justify-center py-1">
              <CircularRing
                percent={stepPct}
                size={78}
                strokeWidth={6.5}
                label={user.dailyLog.steps.toLocaleString()}
                subLabel={`/ ${(stepTarget / 1000).toFixed(1)}k`}
                idSuffix="steps"
              />
            </div>

            <NeuProgressTrack percent={stepPct} heightClass="h-2.5" />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSteps(1000)}
                className="min-h-[40px] rounded-xl neu-btn text-[11px] font-semibold font-stats text-[#F4F6FB]"
              >
                +1,000
              </button>
              <button
                type="button"
                onClick={() => onUpdateSteps(2500)}
                className="min-h-[40px] rounded-xl neu-btn text-[11px] font-semibold font-stats text-[#F4F6FB]"
              >
                +2,500
              </button>
            </div>
          </section>

          {/* Sleep & Recovery Card */}
          <section className="neu-card p-4 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-1.5">
                <Moon className="w-4 h-4 text-[#FF3E8D]" />
                <h3 className="text-xs font-semibold text-[#F4F6FB]">Recovery</h3>
              </div>
              <span className="text-[10px] font-semibold font-stats px-2 py-0.5 rounded-lg whitespace-nowrap neu-inset-sm text-[#FFD15C]">
                {readiness}% {readinessLabel}
              </span>
            </div>

            <div className="text-center py-2 space-y-0.5 rounded-2xl neu-inset-sm">
              <p className="text-2xl font-bold font-stats text-[#F4F6FB]">
                {user.dailyLog.sleepHours.toFixed(1)}
                <span className="text-xs font-normal font-body text-[#7C829D] ml-1">hrs</span>
              </p>
              <p className="text-[11px] text-[#7C829D] leading-tight">
                Target: {sleepTarget.toFixed(1)}h{' '}
                {user.gender === 'female' ? 'Hormonal' : 'CNS'}
              </p>
            </div>

            <NeuProgressTrack percent={sleepPct} heightClass="h-2.5" />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSleep(-0.5)}
                className="min-h-[40px] rounded-xl neu-btn text-[11px] font-semibold font-stats text-[#7C829D] hover:text-[#F4F6FB]"
              >
                - 0.5h
              </button>
              <button
                type="button"
                onClick={() => onUpdateSleep(0.5)}
                className="min-h-[40px] rounded-xl neu-btn text-[11px] font-semibold font-stats text-[#F4F6FB]"
              >
                + 0.5h
              </button>
            </div>
          </section>
        </StaggerCard>

        {/* Recovery Readiness Strip */}
        <StaggerCard index={4}>
          <section className="neu-card px-5 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full neu-inset-sm flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4 text-[#FF6B6B]" />
              </div>
              <span className="text-xs font-medium text-[#F4F6FB]">
                {user.gender === 'female'
                  ? 'Hormonal Recovery Readiness'
                  : 'CNS Recovery Readiness'}
              </span>
            </div>
            <span className="text-xs font-bold font-stats px-2.5 py-1 rounded-xl neu-inset-sm text-[#FFD15C]">
              {readiness}% {readinessLabel}
            </span>
          </section>
        </StaggerCard>
      </div>
    </div>
  );
}
