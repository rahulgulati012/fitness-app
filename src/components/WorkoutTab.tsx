import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  Check,
  ChevronDown,
  ChevronUp,
  Flame,
  Footprints,
  HeartPulse,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Trophy,
} from 'lucide-react';
import type { ThemeTokens, UserProfile } from '../types/kinetix';
import { NEU_PALETTE } from '../services/theme';
import {
  formatRestCountdown,
  type GlobalRestTimerState,
} from './FloatingRestTimer';
import { NeuCheckbox, StaggerCard } from './NeuMotion';

interface WorkoutTabProps {
  user: UserProfile;
  theme: ThemeTokens;
  selectedDayIndex: number;
  todayDayIndex: number;
  restTimer: GlobalRestTimerState;
  onStartRestTimer: (durationSeconds: number, exerciseName?: string) => void;
  onToggleRestTimer: () => void;
  onAdjustRestTimer: (deltaSeconds: number) => void;
  onResetRestTimer: (durationSeconds?: number) => void;
  onSelectDay: (dayIndex: number) => void;
  onToggleWarmupDrill: (dayIndex: number, drillId: string) => void;
  onToggleCardioFinisher: (dayIndex: number) => void;
  onUpdateSet: (
    dayIndex: number,
    exerciseId: string,
    setId: string,
    patch: { weightKg?: number; reps?: number; completed?: boolean }
  ) => void;
  onFinishWorkout: (dayIndex: number) => Promise<boolean | void> | boolean | void;
}

export function WorkoutTab({
  user,
  theme,
  selectedDayIndex,
  todayDayIndex,
  restTimer,
  onStartRestTimer,
  onToggleRestTimer,
  onAdjustRestTimer,
  onResetRestTimer,
  onSelectDay,
  onToggleWarmupDrill,
  onToggleCardioFinisher,
  onUpdateSet,
  onFinishWorkout,
}: WorkoutTabProps) {
  const currentDay = user.split[selectedDayIndex] ?? user.split[0];

  const [warmupExpanded, setWarmupExpanded] = useState(true);
  const [celebrationOpen, setCelebrationOpen] = useState(false);

  const prevWarmupCompleteRef = useRef(false);

  const warmupTotal = currentDay.warmupDrills.length;
  const warmupDone = currentDay.warmupDrills.filter((d) => d.completed).length;
  const allWarmupsDone = warmupTotal > 0 && warmupDone === warmupTotal;

  // Collapse smoothly when user finishes checking the final warm-up drill on training days
  useEffect(() => {
    if (currentDay.isRestDay) {
      setWarmupExpanded(true);
      prevWarmupCompleteRef.current = false;
      return;
    }
    if (allWarmupsDone && !prevWarmupCompleteRef.current) {
      const t = setTimeout(() => setWarmupExpanded(false), 320);
      prevWarmupCompleteRef.current = true;
      return () => clearTimeout(t);
    }
    if (!allWarmupsDone) {
      prevWarmupCompleteRef.current = false;
      setWarmupExpanded(true);
    }
  }, [allWarmupsDone, selectedDayIndex, currentDay.isRestDay]);

  // Overall completion percentage (includes warm-up/recovery items, sets, and optional cardio finisher)
  const totalSets = currentDay.isRestDay
    ? 0
    : currentDay.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const completedSets = currentDay.isRestDay
    ? 0
    : currentDay.exercises.reduce(
        (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
        0
      );
  const cardioUnits = !currentDay.isRestDay && currentDay.cardioFinisher ? 1 : 0;
  const cardioDone =
    !currentDay.isRestDay && currentDay.cardioFinisher?.completed ? 1 : 0;

  const totalUnits = warmupTotal + totalSets + cardioUnits;
  const completedUnits = warmupDone + completedSets + cardioDone;
  const completionPct =
    totalUnits > 0
      ? Math.round((completedUnits / totalUnits) * 100)
      : currentDay.completedToday
        ? 100
        : 0;

  const timerDisplay = restTimer.active ? restTimer.secondsLeft : 90;
  const timerCompleted = restTimer.active && restTimer.completed;
  const timerRunning = restTimer.active && restTimer.running;

  const handleFinish = async () => {
    const streakModalOpened = await onFinishWorkout(currentDay.dayIndex);
    if (!streakModalOpened) {
      setCelebrationOpen(true);
    }
  };

  const warmupHeaderTitle = currentDay.warmupTitle?.startsWith('Warm-Up')
    ? currentDay.warmupTitle
    : `Warm-Up Session (5–8 mins) · ${currentDay.warmupTitle || currentDay.targetMuscle}`;

  return (
    <div className="pb-44 space-y-4">
      {/* 1. Horizontal 7-Day Split Selector (Mon-Sun Mapped) */}
      <div className="px-4 pt-3 space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h1 className="font-display text-xl font-extrabold text-[#F1F5F9]">Workout</h1>
          <span className="neu-section-label font-semibold">
            {user.gender === 'female' ? 'Female Split' : 'Male Split'}
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px] gap-2">
          <span className="font-semibold text-[#94A3B8] truncate">
            {user.goal}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {selectedDayIndex !== todayDayIndex && (
              <button
                type="button"
                onClick={() => onSelectDay(todayDayIndex)}
                className="px-2.5 py-1 rounded-xl neu-btn text-[10px] font-bold uppercase tracking-wider"
                style={{
                  color: NEU_PALETTE.teal,
                }}
              >
                Jump to Today
              </button>
            )}
            <span className="font-stats text-[#94A3B8]">
              Plan v{user.planVersion ?? 1}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1.5 px-0.5">
          {user.split.map((day) => {
            const active = day.dayIndex === currentDay.dayIndex;
            const isToday = day.dayIndex === todayDayIndex;
            return (
              <button
                key={day.dayIndex}
                type="button"
                onClick={() => onSelectDay(day.dayIndex)}
                className={`shrink-0 min-h-[60px] px-3.5 py-2 rounded-2xl text-left neu-day-pill neu-raised-sm ${
                  active ? 'text-[#F1F5F9]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
                style={
                  active
                    ? {
                        borderColor: theme.primary,
                        boxShadow: `5px 5px 12px #14161B, -5px -5px 12px #2A2E38, 0 0 18px ${theme.glow}`,
                      }
                    : isToday
                      ? {
                          borderColor: 'rgba(45, 212, 191, 0.35)',
                        }
                      : undefined
                }
              >
                <div className="flex items-center gap-1.5">
                  <span className="font-display text-xs font-bold whitespace-nowrap">
                    {day.dayLabel} · <span className="font-stats">Day {day.dayIndex + 1}</span>
                  </span>
                  {isToday && (
                    <span
                      className="px-1.5 py-0.5 rounded-md text-[9px] font-extrabold tracking-wider uppercase leading-none text-[#F1F5F9] shrink-0"
                      style={{ background: NEU_PALETTE.primaryGradient }}
                    >
                      TODAY
                    </span>
                  )}
                  {day.completedToday && (
                    <Check className="w-3.5 h-3.5 shrink-0" style={{ color: NEU_PALETTE.teal }} />
                  )}
                </div>
                <p className="text-[10px] text-[#94A3B8] truncate max-w-[140px] mt-0.5">
                  {day.isRestDay ? 'Rest & Recovery' : day.targetMuscle}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Sticky Workout Progress Header & Live Rest Timer Bar */}
      <div className="sticky top-[57px] z-30 px-4">
        <div
          className="neu-raised rounded-2xl p-3.5 space-y-2.5 transition-all"
          style={
            timerCompleted
              ? {
                  borderColor: 'rgba(45, 212, 191, 0.5)',
                  boxShadow: '6px 6px 14px #14161B, -6px -6px 14px #2A2E38, 0 0 24px rgba(45, 212, 191, 0.25)',
                }
              : undefined
          }
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-xs font-extrabold text-[#F1F5F9] truncate">{currentDay.title}</p>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="w-28 h-2 rounded-full neu-inset-sm overflow-hidden p-[1px]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${completionPct}%`,
                      background: NEU_PALETTE.progressGradient,
                    }}
                  />
                </div>
                <span className="text-[11px] font-semibold font-stats text-[#94A3B8]">
                  {completionPct}% Done
                </span>
              </div>
            </div>

            {/* Rest Timer Readout & Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="px-2.5 py-1.5 rounded-xl neu-inset-sm flex items-center gap-1.5">
                <Timer
                  className="w-3.5 h-3.5"
                  style={{ color: timerCompleted ? NEU_PALETTE.teal : NEU_PALETTE.coral }}
                />
                <span
                  className={`text-xs font-bold font-stats ${
                    timerCompleted ? 'neu-timer-glow' : 'text-[#F1F5F9]'
                  }`}
                >
                  {timerCompleted ? 'GO!' : formatRestCountdown(timerDisplay)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!restTimer.active || restTimer.secondsLeft === 0) {
                    onStartRestTimer(restTimer.totalSeconds || 90, currentDay.title);
                  } else {
                    onToggleRestTimer();
                  }
                }}
                aria-label={timerRunning ? 'Pause rest timer' : 'Start rest timer'}
                className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#F1F5F9] neu-btn-primary"
                style={{ background: NEU_PALETTE.primaryGradient }}
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!restTimer.active) {
                    onStartRestTimer(105, currentDay.title);
                  } else {
                    onAdjustRestTimer(15);
                  }
                }}
                className="min-h-[36px] px-2.5 rounded-xl neu-btn text-[11px] font-semibold font-mono-tabular text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                +15s
              </button>
            </div>
          </div>

          {!currentDay.isRestDay && (
            <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
              <span className="neu-section-label font-semibold">Rest Preset</span>
              <div className="flex items-center gap-1.5">
                {[60, 90, 120, 150].map((sec) => {
                  const isSelected = restTimer.totalSeconds === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => onStartRestTimer(sec, currentDay.title)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold font-mono-tabular neu-btn ${
                        isSelected
                          ? 'text-[#2DD4BF] border-[#2DD4BF]/40'
                          : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {sec === 150 ? '2.5m' : `${sec}s`}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => onResetRestTimer(restTimer.totalSeconds || 90)}
                  aria-label="Reset rest timer"
                  className="p-1.5 rounded-lg neu-btn text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3A. REST DAY VIEW (Active Recovery Card & Checklist) */}
      {currentDay.isRestDay ? (
        <div className="px-4 space-y-4">
          <StaggerCard index={0}>
            <section
              className="rounded-3xl neu-raised p-5 space-y-4"
              style={{
                borderColor: theme.borderAccent,
                boxShadow: `6px 6px 14px #14161B, -6px -6px 14px #2A2E38, 0 0 22px ${theme.glow}`,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center text-[#F1F5F9] neu-btn-primary"
                    style={{ background: NEU_PALETTE.primaryGradient }}
                  >
                    <HeartPulse className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span
                      className="neu-section-label font-semibold px-2.5 py-0.5 rounded-md inline-block neu-inset-sm"
                      style={{
                        color: NEU_PALETTE.teal,
                      }}
                    >
                      Active Recovery · Rest Day
                    </span>
                    <h2 className="font-display text-base font-extrabold text-[#F1F5F9] mt-1.5 leading-snug">
                      {currentDay.title}
                    </h2>
                    <p className="text-xs text-[#94A3B8] mt-0.5">{currentDay.targetMuscle}</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.04] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="neu-section-label font-semibold">
                    Recovery Checklist
                  </h3>
                  <span className="text-[11px] font-stats text-[#94A3B8]">
                    {warmupDone}/{warmupTotal} completed
                  </span>
                </div>

                {currentDay.warmupDrills.length > 0 ? (
                  <div className="space-y-2">
                    {currentDay.warmupDrills.map((item) => (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => onToggleWarmupDrill(currentDay.dayIndex, item.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onToggleWarmupDrill(currentDay.dayIndex, item.id);
                          }
                        }}
                        className="w-full min-h-[54px] px-3.5 py-2.5 rounded-2xl neu-inset-sm flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-semibold ${
                              item.completed ? 'text-[#94A3B8] line-through' : 'text-[#F1F5F9]'
                            }`}
                          >
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#94A3B8] mt-0.5">{item.prescription}</p>
                        </div>
                        <NeuCheckbox
                          checked={item.completed}
                          onToggle={() => onToggleWarmupDrill(currentDay.dayIndex, item.id)}
                          ariaLabel={`Toggle ${item.name}`}
                          sizeClass="w-9 h-9"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {currentDay.exercises.map((item) => (
                      <div
                        key={item.id}
                        className="px-3.5 py-2.5 rounded-2xl neu-inset-sm"
                      >
                        <p className="text-xs font-semibold text-[#F1F5F9]">{item.name}</p>
                        <p className="text-[11px] text-[#94A3B8] mt-0.5">{item.cue}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </StaggerCard>

          <StaggerCard index={1}>
            <button
              type="button"
              onClick={handleFinish}
              className="w-full min-h-[54px] rounded-2xl text-sm font-bold text-[#F1F5F9] flex items-center justify-center gap-2 neu-btn-primary"
              style={{
                background: NEU_PALETTE.primaryGradient,
              }}
            >
              <Trophy className="w-4 h-4" />
              <span>
                {currentDay.completedToday
                  ? 'Recovery Day Logged'
                  : 'Complete Rest Day & Sync Squad'}
              </span>
            </button>
          </StaggerCard>
        </div>
      ) : (
        <>
          {/* 3B. TRAINING DAY: Dedicated Warm-Up Session (5–8 mins) */}
          <StaggerCard index={0} className="px-4">
            <section
              className="rounded-3xl neu-raised overflow-hidden transition-all"
              style={{
                borderColor: allWarmupsDone
                  ? 'rgba(45, 212, 191, 0.35)'
                  : 'rgba(255, 107, 139, 0.35)',
              }}
            >
              <button
                type="button"
                onClick={() => setWarmupExpanded((e) => !e)}
                className="w-full min-h-[58px] px-4 py-3.5 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-[#F1F5F9]"
                    style={{
                      background: allWarmupsDone
                        ? NEU_PALETTE.progressGradient
                        : NEU_PALETTE.primaryGradient,
                    }}
                  >
                    {allWarmupsDone ? <Check className="w-4 h-4" /> : <Flame className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#F1F5F9] truncate">
                      {allWarmupsDone ? 'Warm-Up Session Primed' : warmupHeaderTitle}
                    </p>
                    <p className="text-[11px] text-[#94A3B8] truncate">
                      {allWarmupsDone
                        ? `${warmupTotal} drills completed · Joints & CNS ready for working sets`
                        : `${warmupDone} of ${warmupTotal} drills checked · Complete before working sets`}
                    </p>
                  </div>
                </div>
                <div className="text-[#94A3B8] shrink-0">
                  {warmupExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </div>
              </button>

              <AnimatePresence initial={false}>
                {warmupExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden border-t border-white/[0.04]"
                  >
                    <div className="p-3 space-y-2">
                      {currentDay.warmupDrills.map((drill) => (
                        <div
                          key={drill.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => onToggleWarmupDrill(currentDay.dayIndex, drill.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onToggleWarmupDrill(currentDay.dayIndex, drill.id);
                            }
                          }}
                          className="w-full min-h-[50px] px-3.5 py-2.5 rounded-2xl neu-inset-sm flex items-center justify-between gap-3 text-left cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-semibold ${
                                drill.completed ? 'text-[#94A3B8] line-through' : 'text-[#F1F5F9]'
                              }`}
                            >
                              {drill.name}
                            </p>
                            <p className="text-[11px] text-[#94A3B8] mt-0.5">{drill.prescription}</p>
                          </div>
                          <NeuCheckbox
                            checked={drill.completed}
                            onToggle={() => onToggleWarmupDrill(currentDay.dayIndex, drill.id)}
                            ariaLabel={`Toggle ${drill.name}`}
                            sizeClass="w-9 h-9"
                          />
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          </StaggerCard>

          {/* 4. Main Working Sets & Set Logger */}
          <div className="px-4 space-y-3.5">
            {currentDay.exercises.map((exercise, exIdx) => (
              <StaggerCard key={exercise.id} index={exIdx + 1}>
                <section className="neu-raised rounded-3xl p-4 space-y-3.5">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-medium text-[#94A3B8]">
                          {String(exIdx + 1).padStart(2, '0')} · {exercise.muscle}
                        </span>
                        <h3 className="text-base font-bold text-[#F1F5F9] leading-snug">
                          {exercise.name}
                        </h3>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <span
                        className="text-[11px] font-semibold font-stats px-2.5 py-1 rounded-xl neu-inset-sm"
                        style={{
                          color: NEU_PALETTE.teal,
                        }}
                      >
                        {exercise.sets.length} ×{' '}
                        {exercise.repRange || `${exercise.sets[0]?.reps ?? 10} reps`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onStartRestTimer(exercise.restSeconds || 60, exercise.name)
                        }
                        title="Start rest timer"
                        className="inline-flex items-center gap-1 text-[11px] font-stats font-semibold px-2.5 py-1 rounded-xl neu-btn text-[#F1F5F9]"
                      >
                        <Timer className="w-3 h-3" style={{ color: NEU_PALETTE.coral }} />
                        <span>Rest: {exercise.restLabel || `${exercise.restSeconds}s`}</span>
                      </button>
                    </div>

                    <p className="text-xs text-[#94A3B8] leading-relaxed">{exercise.cue}</p>
                  </div>

                  {/* Set Table Header */}
                  <div className="grid grid-cols-[44px_1fr_1fr_48px] gap-2 text-[10px] font-semibold text-[#94A3B8] px-1">
                    <span>Set</span>
                    <span>Weight (kg)</span>
                    <span>Reps / Sec</span>
                    <span className="text-center">Done</span>
                  </div>

                  {/* Set Rows */}
                  <div className="space-y-2">
                    {exercise.sets.map((setRow) => (
                      <div
                        key={setRow.id}
                        className="grid grid-cols-[44px_1fr_1fr_48px] gap-2 items-center p-1.5 rounded-2xl neu-inset-sm"
                        style={
                          setRow.completed
                            ? {
                                borderColor: 'rgba(45, 212, 191, 0.28)',
                              }
                            : undefined
                        }
                      >
                        <span className="text-xs font-bold font-mono-tabular text-[#94A3B8] text-center">
                          {setRow.setNumber}
                        </span>

                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          aria-label={`${exercise.name} set ${setRow.setNumber} weight kg`}
                          value={setRow.weightKg}
                          onChange={(e) =>
                            onUpdateSet(currentDay.dayIndex, exercise.id, setRow.id, {
                              weightKg: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full min-h-[40px] px-2.5 rounded-xl neu-input text-center text-sm font-semibold font-mono-tabular"
                        />

                        <input
                          type="number"
                          min={0}
                          step={1}
                          aria-label={`${exercise.name} set ${setRow.setNumber} reps`}
                          value={setRow.reps}
                          onChange={(e) =>
                            onUpdateSet(currentDay.dayIndex, exercise.id, setRow.id, {
                              reps: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full min-h-[40px] px-2.5 rounded-xl neu-input text-center text-sm font-semibold font-mono-tabular"
                        />

                        <div className="flex items-center justify-center">
                          <NeuCheckbox
                            checked={setRow.completed}
                            onToggle={() => {
                              const nextDone = !setRow.completed;
                              onUpdateSet(currentDay.dayIndex, exercise.id, setRow.id, {
                                completed: nextDone,
                              });
                              if (nextDone) {
                                onStartRestTimer(exercise.restSeconds || 90, exercise.name);
                              }
                            }}
                            ariaLabel={`Mark set ${setRow.setNumber} complete`}
                            sizeClass="w-11 h-11"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </StaggerCard>
            ))}

            {/* 4B. Dedicated Cardio Finisher Card (when specified for the day) */}
            {currentDay.cardioFinisher && (
              <StaggerCard index={currentDay.exercises.length + 1}>
                <section
                  className="rounded-3xl neu-raised p-4 space-y-3"
                  style={
                    currentDay.cardioFinisher.completed
                      ? {
                          borderColor: 'rgba(45, 212, 191, 0.35)',
                        }
                      : undefined
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-[#F1F5F9]"
                        style={{
                          background: currentDay.cardioFinisher.completed
                            ? NEU_PALETTE.progressGradient
                            : '#191C22',
                        }}
                      >
                        <Activity
                          className="w-4 h-4"
                          style={{
                            color: currentDay.cardioFinisher.completed
                              ? '#F1F5F9'
                              : NEU_PALETTE.teal,
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <span
                          className="neu-section-label font-semibold block"
                          style={{ color: NEU_PALETTE.teal }}
                        >
                          {currentDay.cardioFinisher.label || 'Cardio Finisher'}
                        </span>
                        <h3 className="text-base font-bold text-[#F1F5F9] leading-snug">
                          {currentDay.cardioFinisher.name}
                        </h3>
                        <p className="text-xs text-[#94A3B8] mt-0.5">
                          <span className="font-stats">{currentDay.cardioFinisher.duration}</span> · {currentDay.cardioFinisher.details}
                        </p>
                      </div>
                    </div>

                    <NeuCheckbox
                      checked={Boolean(currentDay.cardioFinisher.completed)}
                      onToggle={() => onToggleCardioFinisher(currentDay.dayIndex)}
                      ariaLabel="Mark cardio finisher complete"
                      sizeClass="w-11 h-11"
                    />
                  </div>
                </section>
              </StaggerCard>
            )}

            {/* 4C. Daily Step Goal Note (when specified for Upper days) */}
            {currentDay.dailyGoal && (
              <StaggerCard index={currentDay.exercises.length + 2}>
                <section className="rounded-3xl neu-raised p-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center neu-inset-sm"
                      style={{ color: NEU_PALETTE.teal }}
                    >
                      <Footprints className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span
                        className="neu-section-label font-semibold block"
                        style={{ color: NEU_PALETTE.teal }}
                      >
                        Daily Goal
                      </span>
                      <p className="text-sm font-bold text-[#F1F5F9] leading-snug">
                        {currentDay.dailyGoal}
                      </p>
                    </div>
                  </div>
                </section>
              </StaggerCard>
            )}

            {/* 5. Finish Workout CTA */}
            <StaggerCard index={currentDay.exercises.length + 3} className="pt-2">
              <button
                type="button"
                onClick={handleFinish}
                className="w-full min-h-[54px] rounded-2xl text-sm font-bold text-[#F1F5F9] flex items-center justify-center gap-2 neu-btn-primary"
                style={{
                  background: NEU_PALETTE.primaryGradient,
                }}
              >
                <Trophy className="w-4 h-4" />
                <span>
                  {currentDay.completedToday ? 'Log Session Again' : 'Finish Workout & Sync Squad'}
                </span>
              </button>
            </StaggerCard>
          </div>
        </>
      )}

      {/* Completion Celebration Modal */}
      <AnimatePresence>
        {celebrationOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#14161B]/82 backdrop-blur-sm p-5"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ scale: 0.92, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 16 }}
              className="w-full max-w-[360px] neu-raised rounded-3xl p-6 text-center space-y-4 relative overflow-hidden"
              style={{
                boxShadow: `10px 10px 26px #14161B, -8px -8px 22px #2A2E38, 0 0 36px ${theme.glow}`,
              }}
            >
              <div className="flex justify-center">
                <motion.div
                  initial={{ scale: 0.7 }}
                  animate={{ scale: [0.9, 1.08, 1] }}
                  transition={{ duration: 0.45 }}
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-[#F1F5F9] neu-btn-primary"
                  style={{
                    background: NEU_PALETTE.primaryGradient,
                  }}
                >
                  <Trophy className="w-8 h-8" />
                </motion.div>
              </div>

              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-extrabold text-[#F1F5F9]">Session Locked In</h2>
                <p className="text-xs text-[#94A3B8] leading-relaxed">
                  {user.name.split(/\s+/)[0]}, {currentDay.title} is logged. Your streak is now{' '}
                  <span className="font-stats font-bold text-[#F1F5F9]">{user.streakDays} days</span> and your Squad
                  feed has been updated.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="p-3 rounded-2xl neu-inset-sm">
                  <p className="text-[10px] text-[#94A3B8]">
                    {currentDay.isRestDay ? 'Recovery Items' : 'Sets Logged'}
                  </p>
                  <p className="text-base font-bold font-mono-tabular text-[#F1F5F9] mt-0.5">
                    {currentDay.isRestDay
                      ? `${warmupDone}/${warmupTotal}`
                      : `${completedSets}/${totalSets}`}
                  </p>
                </div>
                <div className="p-3 rounded-2xl neu-inset-sm">
                  <p className="text-[10px] text-[#94A3B8]">Active Streak</p>
                  <p
                    className="text-base font-bold font-mono-tabular mt-0.5"
                    style={{ color: NEU_PALETTE.teal }}
                  >
                    {user.streakDays} Days
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCelebrationOpen(false)}
                className="w-full min-h-[48px] rounded-2xl text-sm font-semibold text-[#F1F5F9] flex items-center justify-center gap-1.5 neu-btn-primary"
                style={{ background: NEU_PALETTE.primaryGradient }}
              >
                <span>Back to Command</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
