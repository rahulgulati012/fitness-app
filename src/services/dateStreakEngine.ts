import type { DailyBioLog, DailyTrendPoint, UserProfile, WorkoutDay } from '../types/kinetix';

export interface DailyLogSummary {
  dateKey: string;
  workoutCompleted: boolean;
  completedSetCount: number;
  waterMl: number;
  steps: number;
  sleepHours: number;
}

export interface DaySnapshot {
  dateKey: string;
  dayIndex: number;
  dailyLog: DailyBioLog;
  split: WorkoutDay[];
  weightKg: number;
  goal: string;
}

export interface RolloverEvaluationResult {
  updatedUser: UserProfile;
  archivedPreviousDay: DaySnapshot | null;
  didDayRollover: boolean;
  didWeeklyReset: boolean;
  didStreakReset: boolean;
  missedDayInfo: {
    missedDateKey: string;
    missedDayName: string;
    todayDayName: string;
  } | null;
  shouldShowMissedModal: boolean;
  shouldShowStreakModal: boolean;
  todayDayIndex: number;
  todayDateKey: string;
}

const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export function getLastActiveStorageKey(userId: string): string {
  return `gymfreak_last_active_${userId}`;
}

export function getLastWeekStorageKey(userId: string): string {
  return `gymfreak_last_week_${userId}`;
}

export function getDaySnapshotStorageKey(userId: string): string {
  return `gymfreak_day_snapshot_${userId}`;
}

export function getMissedPromptStorageKey(userId: string, dateKey: string): string {
  return `gymfreak_missed_prompt_${userId}_${dateKey}`;
}

export function getStreakPopupStorageKey(userId: string, dateKey: string): string {
  return `gymfreak_streak_popup_${userId}_${dateKey}`;
}

function safeStorageGet(key: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota issues
  }
}

export function formatLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y || 2026, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const d = parseLocalDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return formatLocalDateKey(d);
}

/**
 * Maps local calendar date to split dayIndex:
 * 0 = Monday (Day 1) ... 5 = Saturday (Day 6), 6 = Sunday (Rest Day)
 */
export function getSplitDayIndexForDateKey(dateKey: string): number {
  const jsDay = parseLocalDateKey(dateKey).getDay(); // 0 Sun .. 6 Sat
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function getWeekdayNameForSplitIndex(dayIndex: number): string {
  return WEEKDAY_NAMES[((dayIndex % 7) + 7) % 7];
}

/**
 * ISO-8601 week key using Monday as start of week: e.g. "2026-W48".
 */
export function getIsoWeekKey(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNum = d.getDay() || 7; // Mon=1 .. Sun=7
  d.setDate(d.getDate() + 4 - dayNum); // Nearest Thursday decides ISO year
  const isoYear = d.getFullYear();
  const yearStart = new Date(isoYear, 0, 1);
  const diffDays = Math.floor((d.getTime() - yearStart.getTime()) / 86400000);
  const isoWeek = Math.ceil((diffDays + 1) / 7);
  return `${isoYear}-W${String(isoWeek).padStart(2, '0')}`;
}

export function getIsoWeekKeyFromDateKey(dateKey: string): string {
  return getIsoWeekKey(parseLocalDateKey(dateKey));
}

export function resetSplitCheckmarksForNewWeek(split: WorkoutDay[]): WorkoutDay[] {
  return split.map((day) => ({
    ...day,
    completedToday: false,
    warmupDrills: day.warmupDrills.map((drill) => ({
      ...drill,
      completed: false,
    })),
    cardioFinisher: day.cardioFinisher
      ? {
          ...day.cardioFinisher,
          completed: false,
        }
      : undefined,
    exercises: day.exercises.map((ex) => ({
      ...ex,
      sets: ex.sets.map((setRow) => ({
        ...setRow,
        weightKg: 0,
        reps: 0,
        completed: false,
      })),
    })),
  }));
}

export function resetDayCheckmarksForDate(split: WorkoutDay[], targetDayIndex: number): WorkoutDay[] {
  return split.map((day) =>
    day.dayIndex !== targetDayIndex
      ? day
      : {
          ...day,
          completedToday: false,
          warmupDrills: day.warmupDrills.map((drill) => ({
            ...drill,
            completed: false,
          })),
          cardioFinisher: day.cardioFinisher
            ? {
                ...day.cardioFinisher,
                completed: false,
              }
            : undefined,
          exercises: day.exercises.map((ex) => ({
            ...ex,
            sets: ex.sets.map((setRow) => ({
              ...setRow,
              completed: false,
            })),
          })),
        }
  );
}

export function buildFreshDailyLog(user: UserProfile, dateKey: string): DailyBioLog {
  return {
    dateKey,
    waterMl: 0,
    steps: 0,
    sleepHours: user.gender === 'female' ? 8.0 : 7.5,
    workoutCompleted: false,
  };
}

export function buildWeeklyHistoryForRollover(
  user: UserProfile,
  todayDateKey: string,
  didWeeklyReset: boolean
): DailyTrendPoint[] {
  const todayIdx = getSplitDayIndexForDateKey(todayDateKey);
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return labels.map((dayLabel, idx) => {
    const isRestDay = user.split[idx]?.isRestDay ?? (idx === 3 || idx === 6);
    if (idx === todayIdx) {
      return {
        dayIndex: idx,
        dayLabel,
        waterMl: user.dailyLog.waterMl,
        steps: user.dailyLog.steps,
        sleepHours: user.dailyLog.sleepHours,
        workoutCompleted: user.dailyLog.workoutCompleted,
        isRestDay,
      };
    }

    if (didWeeklyReset) {
      return {
        dayIndex: idx,
        dayLabel,
        waterMl: 0,
        steps: 0,
        sleepHours: 0,
        workoutCompleted: false,
        isRestDay,
      };
    }

    const existing = user.weeklyHistory?.[idx];
    return {
      dayIndex: idx,
      dayLabel,
      waterMl: existing?.waterMl ?? 0,
      steps: existing?.steps ?? 0,
      sleepHours: existing?.sleepHours ?? 0,
      workoutCompleted: existing?.workoutCompleted ?? false,
      isRestDay,
    };
  });
}

export function saveDaySnapshot(user: UserProfile, dayIndex?: number): void {
  if (!user?.id || !user.dailyLog?.dateKey) return;
  const resolvedDayIdx =
    typeof dayIndex === 'number'
      ? dayIndex
      : getSplitDayIndexForDateKey(user.dailyLog.dateKey);

  const snapshot: DaySnapshot = {
    dateKey: user.dailyLog.dateKey,
    dayIndex: resolvedDayIdx,
    dailyLog: { ...user.dailyLog },
    split: user.split,
    weightKg: user.metrics.weightKg,
    goal: user.goal,
  };
  safeStorageSet(getDaySnapshotStorageKey(user.id), JSON.stringify(snapshot));
  safeStorageSet(getLastActiveStorageKey(user.id), user.dailyLog.dateKey);
  safeStorageSet(getLastWeekStorageKey(user.id), getIsoWeekKeyFromDateKey(user.dailyLog.dateKey));
}

export function loadDaySnapshot(userId: string): DaySnapshot | null {
  const raw = safeStorageGet(getDaySnapshotStorageKey(userId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as DaySnapshot;
  } catch {
    return null;
  }
}

export function countCompletedSetsForDay(split: WorkoutDay[], dayIndex: number): number {
  const day = split.find((d) => d.dayIndex === dayIndex);
  if (!day) return 0;
  return day.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
    0
  );
}

/**
 * Checks whether the previous scheduled workout day (skipping Sunday and any isRestDay)
 * was missed (workout_completed === false AND 0 completed sets/exercises).
 * Never penalizes brand-new users whose account was created today.
 */
export function detectMissedPreviousWorkoutDay(
  user: UserProfile,
  logsByDate: Map<string, DailyLogSummary>,
  todayDateKey: string,
  previousSnapshot: DaySnapshot | null
): { missedDateKey: string; missedDayName: string } | null {
  const createdDateKey = user.createdAt
    ? formatLocalDateKey(new Date(user.createdAt))
    : todayDateKey;

  if (createdDateKey >= todayDateKey) {
    return null;
  }

  for (let offset = 1; offset <= 6; offset++) {
    const candidateDate = shiftDateKey(todayDateKey, -offset);
    if (candidateDate < createdDateKey) {
      return null;
    }

    const splitIdx = getSplitDayIndexForDateKey(candidateDate);
    // Sunday (6) is always a Rest Day; also skip any rest day in the user's split (e.g., Thursday in Athletic Shred)
    if (splitIdx === 6 || user.split[splitIdx]?.isRestDay) {
      continue;
    }

    const remoteLog = logsByDate.get(candidateDate);
    const snapshotMatch =
      previousSnapshot && previousSnapshot.dateKey === candidateDate ? previousSnapshot : null;

    const remoteCompleted = Boolean(
      remoteLog && (remoteLog.workoutCompleted || remoteLog.completedSetCount > 0)
    );
    const localCompleted = Boolean(
      snapshotMatch &&
        (snapshotMatch.dailyLog.workoutCompleted ||
          Boolean(snapshotMatch.split[splitIdx]?.completedToday) ||
          countCompletedSetsForDay(snapshotMatch.split, splitIdx) > 0)
    );

    if (remoteCompleted || localCompleted) {
      return null;
    }

    return {
      missedDateKey: candidateDate,
      missedDayName: getWeekdayNameForSplitIndex(splitIdx),
    };
  }

  return null;
}

export function markStreakPopupShownToday(userId: string, todayDateKey: string): void {
  safeStorageSet(getStreakPopupStorageKey(userId, todayDateKey), '1');
}

export function hasStreakPopupShownToday(userId: string, todayDateKey: string): boolean {
  return safeStorageGet(getStreakPopupStorageKey(userId, todayDateKey)) === '1';
}

export function markMissedPromptShownToday(userId: string, todayDateKey: string): void {
  safeStorageSet(getMissedPromptStorageKey(userId, todayDateKey), '1');
}

export function hasMissedPromptShownToday(userId: string, todayDateKey: string): boolean {
  return safeStorageGet(getMissedPromptStorageKey(userId, todayDateKey)) === '1';
}

export function getStreakMilestoneCopy(streakDays: number): {
  headline: string;
  message: string;
} {
  if (streakDays <= 2) {
    return {
      headline: `${streakDays} DAYS STRONG`,
      message:
        "Two days down. Momentum is built when you show up after the first day's hype fades.",
    };
  }
  if (streakDays === 3) {
    return {
      headline: '3 DAYS STRONG',
      message: 'Three days locked in. Discipline is officially louder than your excuses.',
    };
  }
  return {
    headline: `${streakDays} DAYS STRONG`,
    message: "Unstoppable. Most people quit by now—you're just warming up.",
  };
}

/**
 * Runs the complete Date, Auto-Logging, Weekly Monday Reset & Streak evaluation lifecycle.
 */
export function evaluateRolloverLifecycle(
  user: UserProfile,
  options?: {
    now?: Date;
    logsByDate?: Map<string, DailyLogSummary>;
    inMemoryPreviousSnapshot?: DaySnapshot | null;
  }
): RolloverEvaluationResult {
  const now = options?.now ?? new Date();
  const todayDateKey = formatLocalDateKey(now);
  const todayDayIndex = getSplitDayIndexForDateKey(todayDateKey);
  const currentIsoWeek = getIsoWeekKey(now);
  const logsByDate = options?.logsByDate ?? new Map<string, DailyLogSummary>();

  const storedLastActive = safeStorageGet(getLastActiveStorageKey(user.id));
  const storedLastWeek = safeStorageGet(getLastWeekStorageKey(user.id));
  const storedSnapshot = options?.inMemoryPreviousSnapshot ?? loadDaySnapshot(user.id);

  let latestRemoteDateKey: string | null = null;
  for (const key of logsByDate.keys()) {
    if (key <= todayDateKey && (!latestRemoteDateKey || key > latestRemoteDateKey)) {
      latestRemoteDateKey = key;
    }
  }

  // Determine previous active date if any
  const inferredLastDate =
    storedLastActive ||
    (storedSnapshot?.dateKey && storedSnapshot.dateKey !== todayDateKey
      ? storedSnapshot.dateKey
      : user.dailyLog?.dateKey && user.dailyLog.dateKey !== todayDateKey
        ? user.dailyLog.dateKey
        : latestRemoteDateKey && latestRemoteDateKey !== todayDateKey
          ? latestRemoteDateKey
          : null);

  const didDayRollover = Boolean(inferredLastDate && inferredLastDate !== todayDateKey);

  // Determine whether a new ISO week (Monday rollover) started
  const inferredLastWeek =
    storedLastWeek ||
    (inferredLastDate
      ? getIsoWeekKeyFromDateKey(inferredLastDate)
      : latestRemoteDateKey
        ? getIsoWeekKeyFromDateKey(latestRemoteDateKey)
        : currentIsoWeek);
  const didWeeklyReset = inferredLastWeek !== currentIsoWeek;

  // Build snapshot to archive if previous day wasn't finalized yet
  let archivedPreviousDay: DaySnapshot | null = null;
  if (didDayRollover && inferredLastDate) {
    if (storedSnapshot && storedSnapshot.dateKey === inferredLastDate) {
      archivedPreviousDay = storedSnapshot;
    } else if (user.dailyLog && user.dailyLog.dateKey === inferredLastDate) {
      archivedPreviousDay = {
        dateKey: inferredLastDate,
        dayIndex: getSplitDayIndexForDateKey(inferredLastDate),
        dailyLog: { ...user.dailyLog },
        split: user.split,
        weightKg: user.metrics.weightKg,
        goal: user.goal,
      };
    }
  }

  let nextUser: UserProfile = {
    ...user,
    currentSplitDay: todayDayIndex,
  };

  // Apply weekly reset (clears all completed checkmarks while preserving exercises/weights/reps)
  if (didWeeklyReset) {
    nextUser = {
      ...nextUser,
      split: resetSplitCheckmarksForNewWeek(nextUser.split),
    };
  } else if (didDayRollover) {
    // Same week new day: ensure today's split day starts fresh if stale
    if (!nextUser.dailyLog || nextUser.dailyLog.dateKey !== todayDateKey) {
      nextUser = {
        ...nextUser,
        split: resetDayCheckmarksForDate(nextUser.split, todayDayIndex),
      };
    }
  }

  // Ensure dailyLog belongs to todayDateKey
  if (!nextUser.dailyLog || nextUser.dailyLog.dateKey !== todayDateKey || didDayRollover) {
    // Only reset if the current dailyLog is NOT already today's live cloud log
    if (!nextUser.dailyLog || nextUser.dailyLog.dateKey !== todayDateKey) {
      nextUser = {
        ...nextUser,
        dailyLog: buildFreshDailyLog(nextUser, todayDateKey),
      };
    }
  }

  // Sync weekly history
  if (didWeeklyReset || didDayRollover) {
    nextUser = {
      ...nextUser,
      weeklyHistory: buildWeeklyHistoryForRollover(nextUser, todayDateKey, didWeeklyReset),
    };
  }

  // Missed day detection & streak reset
  const missedCheck = detectMissedPreviousWorkoutDay(
    nextUser,
    logsByDate,
    todayDateKey,
    storedSnapshot
  );

  let didStreakReset = false;
  let missedDayInfo: RolloverEvaluationResult['missedDayInfo'] = null;
  let shouldShowMissedModal = false;

  if (missedCheck) {
    if (nextUser.streakDays !== 0) {
      nextUser = {
        ...nextUser,
        streakDays: 0,
      };
      didStreakReset = true;
    }
    missedDayInfo = {
      missedDateKey: missedCheck.missedDateKey,
      missedDayName: missedCheck.missedDayName,
      todayDayName: getWeekdayNameForSplitIndex(todayDayIndex),
    };
    if (!hasMissedPromptShownToday(nextUser.id, todayDateKey)) {
      shouldShowMissedModal = true;
    }
  }

  // Huge streak milestone modal check (2+ days strong, once per day, suppressed if missed yesterday)
  const shouldShowStreakModal =
    !missedCheck &&
    nextUser.streakDays >= 2 &&
    !hasStreakPopupShownToday(nextUser.id, todayDateKey);

  // Persist current active date & ISO week keys
  safeStorageSet(getLastActiveStorageKey(nextUser.id), todayDateKey);
  safeStorageSet(getLastWeekStorageKey(nextUser.id), currentIsoWeek);

  // Update snapshot for today
  saveDaySnapshot(nextUser, todayDayIndex);

  return {
    updatedUser: nextUser,
    archivedPreviousDay,
    didDayRollover,
    didWeeklyReset,
    didStreakReset,
    missedDayInfo,
    shouldShowMissedModal,
    shouldShowStreakModal,
    todayDayIndex,
    todayDateKey,
  };
}
