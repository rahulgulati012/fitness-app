import { useEffect, useState } from 'react';
import {
  Bell,
  Flame,
  Lock,
  LogOut,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import type {
  Gender,
  PhysiqueGoal,
  ReminderSettings,
  ThemeTokens,
  UserProfile,
} from '../types/kinetix';
import {
  calculateBmi,
  calculateSleepTargetHours,
  calculateWaterTargetMl,
  NEU_PALETTE,
} from '../services/theme';
import { FEMALE_GOALS, MALE_GOALS } from '../services/db';
import { generateAthleteBlueprint } from '../services/blueprintFallback';
import { AthleteAvatar } from './AthleteAvatar';
import { NeuDumbbellLoader, NeuSkeletonCards, StaggerCard } from './NeuMotion';
import { PWAInstallButton } from './PWAInstallButton';

interface RegenLimitState {
  count: number;
  lockUntil: number | null;
}

const MAX_DAILY_REGENS = 3;
const LOCK_DURATION_MS = 24 * 60 * 60 * 1000;

function getRegenStorageKey(userId: string): string {
  return `gymfreak_regen_limit_${userId}`;
}

function readRegenLimit(userId: string): RegenLimitState {
  try {
    const raw = localStorage.getItem(getRegenStorageKey(userId));
    if (!raw) return { count: 0, lockUntil: null };
    const parsed = JSON.parse(raw) as Partial<RegenLimitState>;
    const count = typeof parsed.count === 'number' && parsed.count >= 0 ? parsed.count : 0;
    const lockUntil = typeof parsed.lockUntil === 'number' ? parsed.lockUntil : null;

    if (lockUntil !== null && Date.now() >= lockUntil) {
      const resetState: RegenLimitState = { count: 0, lockUntil: null };
      localStorage.setItem(getRegenStorageKey(userId), JSON.stringify(resetState));
      return resetState;
    }

    return { count, lockUntil };
  } catch {
    return { count: 0, lockUntil: null };
  }
}

function writeRegenLimit(userId: string, state: RegenLimitState): void {
  try {
    localStorage.setItem(getRegenStorageKey(userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function formatLockCountdown(msRemaining: number): string {
  const safeMs = Math.max(0, msRemaining);
  const totalMinutes = Math.ceil(safeMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}

interface ProfileTabProps {
  user: UserProfile;
  theme: ThemeTokens;
  onUpdateProfileAndPlan: (updated: {
    gender: Gender;
    metrics: UserProfile['metrics'];
    goal: PhysiqueGoal;
    schedule: UserProfile['schedule'];
    split: UserProfile['split'];
    quotes: string[];
    blueprintSource: 'gemini-2.5-flash' | 'kinetix-engine';
    planVersion: number;
  }) => Promise<void> | void;
  onUpdateReminders: (reminders: ReminderSettings) => void;
  onTestReminder: (kind: 'workout' | 'hydration' | 'bedtime') => void;
  onSignOut: () => void;
}

function ToggleSwitch({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: () => void;
  theme: ThemeTokens;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="w-12 h-7 rounded-full p-1 transition-all shrink-0 flex items-center neu-inset-sm"
      style={{
        background: checked ? NEU_PALETTE.primaryGradient : '#14161F',
        justifyContent: checked ? 'flex-end' : 'flex-start',
        boxShadow: checked
          ? '0 0 12px rgba(255, 62, 141, 0.35)'
          : 'inset 3px 3px 7px #0B0C11, inset -3px -3px 7px #222534',
      }}
    >
      <span className="w-5 h-5 rounded-full bg-[#F4F6FB] shadow-md block" />
    </button>
  );
}

export function ProfileTab({
  user,
  theme,
  onUpdateProfileAndPlan,
  onUpdateReminders,
  onTestReminder,
  onSignOut,
}: ProfileTabProps) {
  const goalOptions = user.gender === 'female' ? FEMALE_GOALS : MALE_GOALS;
  const [weightKg, setWeightKg] = useState(user.metrics.weightKg);
  const [heightCm, setHeightCm] = useState(user.metrics.heightCm);
  const [age, setAge] = useState(user.metrics.age);
  const [goal, setGoal] = useState<PhysiqueGoal>(() =>
    goalOptions.some((g) => g.title === user.goal) ? user.goal : goalOptions[0].title
  );
  const [workoutTime, setWorkoutTime] = useState(user.schedule.workoutTime);
  const [bedTime, setBedTime] = useState(user.schedule.bedTime);
  const [customInstruction, setCustomInstruction] = useState('');
  const [regenerating, setRegenerating] = useState(false);

  const [regenLimit, setRegenLimit] = useState<RegenLimitState>(() =>
    readRegenLimit(user.id)
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const fresh = readRegenLimit(user.id);
    setRegenLimit(fresh);
  }, [user.id]);

  const isLocked =
    regenLimit.count >= MAX_DAILY_REGENS &&
    regenLimit.lockUntil !== null &&
    nowMs < regenLimit.lockUntil;

  useEffect(() => {
    if (regenLimit.lockUntil === null) return;
    const interval = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (regenLimit.lockUntil !== null && current >= regenLimit.lockUntil) {
        const cleared: RegenLimitState = { count: 0, lockUntil: null };
        writeRegenLimit(user.id, cleared);
        setRegenLimit(cleared);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [regenLimit.lockUntil, user.id]);

  const bmi = calculateBmi(heightCm, weightKg);
  const waterTarget = calculateWaterTargetMl(weightKg);
  const sleepTarget = calculateSleepTargetHours(user.gender);

  const attemptsRemaining = Math.max(0, MAX_DAILY_REGENS - regenLimit.count);
  const lockCountdownLabel =
    isLocked && regenLimit.lockUntil !== null
      ? `Locked for ${formatLockCountdown(regenLimit.lockUntil - nowMs)} (3/3 Daily Limit Reached)`
      : '';

  const handleSaveAndRegenerate = async () => {
    const currentLimit = readRegenLimit(user.id);
    if (
      currentLimit.count >= MAX_DAILY_REGENS &&
      currentLimit.lockUntil !== null &&
      Date.now() < currentLimit.lockUntil
    ) {
      setRegenLimit(currentLimit);
      setNowMs(Date.now());
      return;
    }

    const nextCount = Math.min(MAX_DAILY_REGENS, currentLimit.count + 1);
    const nextLockUntil =
      nextCount >= MAX_DAILY_REGENS ? Date.now() + LOCK_DURATION_MS : null;
    const updatedLimit: RegenLimitState = {
      count: nextCount,
      lockUntil: nextLockUntil,
    };
    writeRegenLimit(user.id, updatedLimit);
    setRegenLimit(updatedLimit);
    setNowMs(Date.now());

    setRegenerating(true);
    const nextPlanVersion = (user.planVersion ?? 0) + 1;
    const nextMetrics = { heightCm, weightKg, age };
    const nextSchedule = { ...user.schedule, workoutTime, bedTime };
    const safeGoal = goalOptions.some((g) => g.title === goal) ? goal : goalOptions[0].title;

    try {
      const result = await generateAthleteBlueprint({
        name: user.name,
        gender: user.gender,
        goal: safeGoal,
        metrics: nextMetrics,
        schedule: nextSchedule,
        variationSeed: nextPlanVersion,
        previousSplit: user.split,
        customInstruction: customInstruction.trim() || undefined,
      });

      await onUpdateProfileAndPlan({
        gender: user.gender,
        metrics: nextMetrics,
        goal: safeGoal,
        schedule: nextSchedule,
        split: result.split,
        quotes: result.quotes,
        blueprintSource: result.source,
        planVersion: nextPlanVersion,
      });
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="px-4 pt-4 pb-36 space-y-4">
      {/* Athlete Summary Card with Raised Circular Ring + Top-Right Gradient Badge */}
      <StaggerCard index={0} className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h1 className="font-display text-xl font-bold text-[#F4F6FB]">Profile</h1>
          <span className="neu-section-label font-semibold">Athlete Settings</span>
        </div>
        <section className="neu-card p-5 flex items-center gap-4">
          <AthleteAvatar
            name={user.name}
            avatarUrl={user.avatarUrl}
            gender={user.gender}
            sizeClass="w-16 h-16"
            ring
            badge={
              <span className="inline-flex items-center gap-0.5 font-stats">
                <Flame className="w-3 h-3" />
                {user.streakDays}
              </span>
            }
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-bold text-[#F4F6FB] truncate">{user.name}</h2>
            <p className="text-xs text-[#7C829D] truncate">
              {user.username} · {user.email}
            </p>
            <p className="text-[11px] font-semibold mt-1 text-[#FFD15C]">
              {user.goal} · <span className="font-stats">BMI {bmi} · {waterTarget.toLocaleString()}</span> ml/day
            </p>
          </div>
        </section>
      </StaggerCard>

      {/* Body Metrics & Goal Editor */}
      <StaggerCard index={1}>
        <section className="neu-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#FF6B6B]" />
              <h2 className="neu-section-label font-semibold">Personalize Routine</h2>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-lg neu-inset-sm text-[#FFD15C]">
                {user.gender === 'female' ? 'Female Protocol' : 'Male Protocol'}
              </span>
              <span className="text-[10px] text-[#7C829D] font-stats">
                v{user.planVersion ?? 1}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="edit-weight" className="text-[11px] text-[#7C829D] block">
                Weight (kg)
              </label>
              <input
                id="edit-weight"
                type="number"
                step={0.5}
                min={35}
                max={180}
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value) || 55)}
                className="w-full min-h-[42px] px-3 rounded-2xl neu-input text-sm font-stats"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-height" className="text-[11px] text-[#7C829D] block">
                Height (cm)
              </label>
              <input
                id="edit-height"
                type="number"
                min={130}
                max={220}
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value) || 168)}
                className="w-full min-h-[42px] px-3 rounded-2xl neu-input text-sm font-stats"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-age" className="text-[11px] text-[#7C829D] block">
                Age
              </label>
              <input
                id="edit-age"
                type="number"
                min={16}
                max={85}
                value={age}
                onChange={(e) => setAge(Number(e.target.value) || 26)}
                className="w-full min-h-[42px] px-3 rounded-2xl neu-input text-sm font-stats"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="edit-goal" className="text-[11px] text-[#7C829D] block">
              Active Physique Goal
            </label>
            <select
              id="edit-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value as PhysiqueGoal)}
              className="w-full min-h-[44px] px-3 rounded-2xl neu-input text-sm font-medium"
            >
              {goalOptions.map((g) => (
                <option key={g.title} value={g.title} className="bg-[#1B1D29] text-[#F4F6FB]">
                  {g.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="edit-workout-time" className="text-[11px] text-[#7C829D] block">
                Workout Alert Time
              </label>
              <input
                id="edit-workout-time"
                type="time"
                value={workoutTime}
                onChange={(e) => setWorkoutTime(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-2xl neu-input text-xs font-stats"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-bed-time" className="text-[11px] text-[#7C829D] block">
                Target Bedtime
              </label>
              <input
                id="edit-bed-time"
                type="time"
                value={bedTime}
                onChange={(e) => setBedTime(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-2xl neu-input text-xs font-stats"
              />
            </div>
          </div>

          <div className="px-3.5 py-2.5 rounded-2xl neu-inset-sm text-[11px] text-[#7C829D] space-y-0.5">
            <p className="neu-section-label font-semibold">Active Split Lead</p>
            <p className="font-semibold text-[#F4F6FB] truncate">
              {user.split[0]?.title} · {user.split[0]?.exercises[0]?.name}
            </p>
          </div>

          {/* Custom Plan Instruction Input + Daily Attempt Limit */}
          <div className="space-y-1.5">
            <label htmlFor="custom-plan-prompt" className="text-[11px] font-medium text-[#F4F6FB] block">
              Customize Plan Instructions (Optional)
            </label>
            <textarea
              id="custom-plan-prompt"
              rows={3}
              disabled={isLocked || regenerating}
              value={customInstruction}
              onChange={(e) => setCustomInstruction(e.target.value)}
              placeholder="Want something specific? (e.g., focus more on upper chest, replace barbell squats, dumbbells only...)"
              className="w-full px-3.5 py-2.5 rounded-2xl neu-input text-xs resize-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <p className="text-[11px] text-[#7C829D] leading-snug">
              ⚠️ You can customize or regenerate your plan up to <span className="font-stats font-semibold text-[#F4F6FB]">3</span> times per day (<span className="font-stats font-bold text-[#FFD15C]">{attemptsRemaining}/3</span> left).
            </p>
          </div>

          {regenerating && (
            <div className="p-4 rounded-2xl neu-inset-sm space-y-4">
              <NeuDumbbellLoader
                title="Updating Custom Blueprint..."
                subtitle="Tailoring exercises, sets, and progression cues..."
              />
              <NeuSkeletonCards count={2} />
            </div>
          )}

          <button
            type="button"
            disabled={isLocked || regenerating}
            onClick={handleSaveAndRegenerate}
            className={`w-full min-h-[46px] rounded-2xl text-xs font-semibold text-[#F4F6FB] flex items-center justify-center gap-2 disabled:opacity-65 disabled:cursor-not-allowed ${
              isLocked ? 'neu-inset-sm' : 'neu-btn-primary'
            }`}
            style={
              isLocked
                ? { background: '#14161F' }
                : undefined
            }
          >
            {isLocked ? (
              <>
                <Lock className="w-4 h-4 text-[#FF3E8D] shrink-0" />
                <span className="font-stats">{lockCountdownLabel}</span>
              </>
            ) : regenerating ? (
              <NeuDumbbellLoader compact title="Updating Custom Blueprint..." />
            ) : (
              <>
                <RefreshCw className="w-4 h-4" />
                <span>Save Metrics &amp; Regenerate Plan</span>
              </>
            )}
          </button>
        </section>
      </StaggerCard>

      {/* Smart Push Notification & Reminder Center */}
      <StaggerCard index={2}>
        <section className="neu-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#FFD15C]" />
            <h2 className="neu-section-label font-semibold">Smart Reminder Center</h2>
          </div>

          <div className="space-y-3 divide-y divide-white/[0.04]">
            <div className="pt-1 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F4F6FB]">Workout Time Alert</p>
                  <p className="text-[11px] text-[#7C829D]">
                    Personalized quote nudge at {workoutTime}
                  </p>
                </div>
                <ToggleSwitch
                  checked={user.reminders.workoutAlert}
                  label="Toggle Workout Time Alert"
                  theme={theme}
                  onToggle={() =>
                    onUpdateReminders({
                      ...user.reminders,
                      workoutAlert: !user.reminders.workoutAlert,
                    })
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => onTestReminder('workout')}
                className="w-full min-h-[40px] rounded-xl neu-btn text-xs font-medium text-[#F4F6FB] flex items-center justify-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5 text-[#FFD15C]" />
                <span>Test Notification Now</span>
              </button>
            </div>

            <div className="pt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F4F6FB]">Hydration &amp; Step Pings</p>
                  <p className="text-[11px] text-[#7C829D]">
                    Every 3h: 300ml water + 1,000 step prompt
                  </p>
                </div>
                <ToggleSwitch
                  checked={user.reminders.hydrationAndStepsPing}
                  label="Toggle Hydration and Step Pings"
                  theme={theme}
                  onToggle={() =>
                    onUpdateReminders({
                      ...user.reminders,
                      hydrationAndStepsPing: !user.reminders.hydrationAndStepsPing,
                    })
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => onTestReminder('hydration')}
                className="w-full min-h-[40px] rounded-xl neu-btn text-xs font-medium text-[#F4F6FB] flex items-center justify-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5 text-[#FF6B6B]" />
                <span>Test Hydration &amp; Step Ping</span>
              </button>
            </div>

            <div className="pt-3 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F4F6FB]">Bedtime Wind-Down Alert</p>
                  <p className="text-[11px] text-[#7C829D]">
                    30m before {bedTime} for {sleepTarget.toFixed(1)}h recovery
                  </p>
                </div>
                <ToggleSwitch
                  checked={user.reminders.bedtimeWindDown}
                  label="Toggle Bedtime Wind-Down Alert"
                  theme={theme}
                  onToggle={() =>
                    onUpdateReminders({
                      ...user.reminders,
                      bedtimeWindDown: !user.reminders.bedtimeWindDown,
                    })
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => onTestReminder('bedtime')}
                className="w-full min-h-[40px] rounded-xl neu-btn text-xs font-medium text-[#F4F6FB] flex items-center justify-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5 text-[#FF3E8D]" />
                <span>Test Bedtime Alert Now</span>
              </button>
            </div>
          </div>
        </section>
      </StaggerCard>

      {/* PWA Install + Account Controls */}
      <StaggerCard index={3}>
        <section className="neu-card p-5 space-y-3">
          <PWAInstallButton theme={theme} />

          <button
            type="button"
            onClick={onSignOut}
            className="w-full min-h-[46px] rounded-2xl neu-btn text-xs font-semibold text-[#F4F6FB] flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4 text-[#FF3E8D]" />
            <span>Sign Out</span>
          </button>
        </section>
      </StaggerCard>
    </div>
  );
}
