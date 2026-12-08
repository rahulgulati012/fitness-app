import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Activity,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  Footprints,
  HeartPulse,
  Pause,
  Play,
  Plus,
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
import { NeuCheckbox, NeuProgressTrack, StaggerCard } from './NeuMotion';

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
  onAddSet: (dayIndex: number, exerciseId: string) => void;
  onFinishWorkout: (dayIndex: number) => Promise<boolean | void> | boolean | void;
}

export function WorkoutTab({
  user,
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
  onAddSet,
  onFinishWorkout,
}: WorkoutTabProps) {
  const currentDay = user.split[selectedDayIndex] ?? user.split[0];

  const warmupTotal = currentDay.warmupDrills.length;
  const warmupDone = currentDay.warmupDrills.filter((d) => d.completed).length;
  const allWarmupsDone = warmupTotal > 0 && warmupDone === warmupTotal;

  const [warmupExpanded, setWarmupExpanded] = useState(
    () => currentDay.isRestDay || !allWarmupsDone
  );
  const [celebrationOpen, setCelebrationOpen] = useState(false);

  const prevWarmupCompleteRef = useRef(!currentDay.isRestDay && allWarmupsDone);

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
          <h1 className="font-display text-xl font-bold text-[#F4F6FB]">Workout</h1>
          <span className="neu-section-label font-semibold">
            {user.gender === 'female' ? 'Female Split' : 'Male Split'}
          </span>
        </div>
        <div className="flex items-center justify-between text-[11px] gap-2">
          <span className="font-semibold text-[#7C829D] truncate">
            {user.goal}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {selectedDayIndex !== todayDayIndex && (
              <button
                type="button"
                onClick={() => onSelectDay(todayDayIndex)}
                className="px-2.5 py-1 rounded-xl neu-btn text-[10px] font-bold uppercase tracking-wider text-[#FFD15C]"
              >
                Jump to Today
              </button>
            )}
            <span className="font-stats text-[#7C829D]">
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
                className={`shrink-0 min-h-[60px] px-3.5 py-2 rounded-[18px] text-left neu-day-pill neu-btn ${
                  active ? 'text-[#F4F6FB]' : 'text-[#7C829D] hover:text-[#F4F6FB]'
                }`}
                style={
                  active
                    ? {
                        borderColor: 'rgba(255, 62, 141, 0.55)',
                        boxShadow:
                          '5px 5px 12px #0D0E14, -4px -4px 10px #252838, 0 0 14px rgba(255, 62, 141, 0.3)',
                      }
                    : isToday
                      ? {
                          borderColor: 'rgba(255, 209, 92, 0.35)',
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
                      className="px-1.5 py-0.5 rounded-md text-[9px] font-bold tracking-wider uppercase leading-none text-[#F4F6FB] shrink-0"
                      style={{ background: NEU_PALETTE.primaryGradient }}
                    >
                      TODAY
                    </span>
                  )}
                  {day.completedToday && (
                    <Check className="w-3.5 h-3.5 shrink-0 text-[#FFD15C]" />
                  )}
                </div>
                <p className="text-[10px] text-[#7C829D] truncate max-w-[140px] mt-0.5">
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
          className="neu-card p-3.5 space-y-2.5 transition-all"
          style={
            timerCompleted
              ? {
                  borderColor: 'rgba(255, 209, 92, 0.5)',
                  boxShadow:
                    '8px 8px 18px #0D0E14, -6px -6px 16px #252838, 0 0 24px rgba(255, 209, 92, 0.25)',
                }
              : undefined
          }
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="font-display text-xs font-bold leading-[1.25] text-[#F4F6FB] truncate">
                {currentDay.title}
              </p>
              <div className="flex items-center gap-2 mt-1.5">
                <div className="w-28">
                  <NeuProgressTrack percent={completionPct} heightClass="h-2.5" />
                </div>
                <span className="text-[11px] font-semibold font-stats text-[#7C829D] whitespace-nowrap">
                  {completionPct}% Done
                </span>
              </div>
            </div>

            {/* Rest Timer Readout & Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="px-2.5 py-1.5 rounded-xl neu-inset-sm flex items-center gap-1.5">
                <Timer
                  className="w-3.5 h-3.5"
                  style={{ color: timerCompleted ? NEU_PALETTE.yellow : NEU_PALETTE.coral }}
                />
                <span
                  className={`text-xs font-bold font-stats ${
                    timerCompleted ? 'neu-timer-glow' : 'text-[#F4F6FB]'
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
                className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#F4F6FB] neu-btn-primary"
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
                className="min-h-[36px] px-2.5 rounded-xl neu-btn text-[11px] font-semibold font-stats text-[#7C829D] hover:text-[#F4F6FB]"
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
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold font-stats neu-btn ${
                        isSelected
                          ? 'text-[#FFD15C] border-[#FF3E8D]/45'
                          : 'text-[#7C829D] hover:text-[#F4F6FB]'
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
                  className="p-1.5 rounded-lg neu-btn text-[#7C829D] hover:text-[#F4F6FB]"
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
            <section className="neu-card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center neu-inset-sm">
                    <HeartPulse className="w-5 h-5 text-[#FF6B6B]" />
                  </div>
                  <div className="min-w-0">
                    <span className="neu-section-label font-semibold px-2.5 py-0.5 rounded-md inline-block neu-inset-sm text-[#FFD15C]">
                      Active Recovery · Rest Day
                    </span>
                    <h2 className="font-display text-[22px] font-bold leading-[1.25] text-[#F4F6FB] mt-1.5">
                      {currentDay.title}
                    </h2>
                    <p className="text-xs text-[#7C829D] mt-0.5">{currentDay.targetMuscle}</p>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.04] space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="neu-section-label font-semibold">
                    Recovery Checklist
                  </h3>
                  <span className="text-[11px] font-stats text-[#7C829D]">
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
                              item.completed ? 'text-[#7C829D] line-through' : 'text-[#F4F6FB]'
                            }`}
                          >
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#7C829D] mt-0.5">{item.prescription}</p>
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
                        <p className="text-xs font-semibold text-[#F4F6FB]">{item.name}</p>
                        <p className="text-[11px] text-[#7C829D] mt-0.5">{item.cue}</p>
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
              className="w-full min-h-[54px] rounded-2xl text-sm font-bold text-[#F4F6FB] flex items-center justify-center gap-2 neu-btn-primary"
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
              className="neu-card overflow-hidden transition-all"
              style={{
                borderColor: allWarmupsDone
                  ? 'rgba(255, 209, 92, 0.35)'
                  : 'rgba(255, 107, 107, 0.3)',
              }}
            >
              <button
                type="button"
                onClick={() => setWarmupExpanded((e) => !e)}
                className="w-full min-h-[58px] px-4 py-3.5 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-[#F4F6FB]"
                    style={{
                      background: NEU_PALETTE.primaryGradient,
                      boxShadow: '0 0 12px rgba(255, 62, 141, 0.35)',
                    }}
                  >
                    {allWarmupsDone ? <Check className="w-4 h-4" /> : <Flame className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#F4F6FB] truncate">
                      {allWarmupsDone ? 'Warm-Up Session Primed' : warmupHeaderTitle}
                    </p>
                    <p className="text-[11px] text-[#7C829D] truncate">
                      {allWarmupsDone
                        ? `${warmupTotal} drills completed · Joints & CNS ready for working sets`
                        : `${warmupDone} of ${warmupTotal} drills checked · Complete before working sets`}
                    </p>
                  </div>
                </div>
                <div className="text-[#7C829D] shrink-0">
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
                                drill.completed ? 'text-[#7C829D] line-through' : 'text-[#F4F6FB]'
                              }`}
                            >
                              {drill.name}
                            </p>
                            <p className="text-[11px] text-[#7C829D] mt-0.5">{drill.prescription}</p>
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

          {/* 4. Main Working Sets & Set Logger (Sculpted List Cards) */}
          <div className="px-4 space-y-3.5">
            {currentDay.exercises.map((exercise, exIdx) => {
              const exCompletedSets = exercise.sets.filter((s) => s.completed).length;
              return (
                <StaggerCard key={exercise.id} index={exIdx + 1}>
                  <section className="neu-card p-4 space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {/* Recessed/Raised Circular Icon Well */}
                        <div className="w-10 h-10 rounded-full shrink-0 neu-inset-sm flex items-center justify-center">
                          <Dumbbell
                            className="w-4 h-4"
                            style={{
                              color:
                                exCompletedSets === exercise.sets.length && exercise.sets.length > 0
                                  ? NEU_PALETTE.yellow
                                  : NEU_PALETTE.coral,
                            }}
                          />
                        </div>

                        <div className="min-w-0">
                          <span className="neu-section-label font-semibold block">
                            {String(exIdx + 1).padStart(2, '0')} · {exercise.muscle}
                          </span>
                          <h3 className="text-base font-bold text-[#F4F6FB] leading-snug mt-0.5">
                            {exercise.name}
                          </h3>
                        </div>
                      </div>

                      {/* Subtle Right-Aligned Stats */}
                      <span className="text-[11px] font-stats font-bold px-2.5 py-1 rounded-xl neu-inset-sm text-[#FFD15C] shrink-0">
                        {exCompletedSets}/{exercise.sets.length}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold font-stats px-2.5 py-1 rounded-xl neu-inset-sm text-[#FFD15C]">
                        {exercise.sets.length} ×{' '}
                        {exercise.repRange || `${exercise.sets[0]?.reps ?? 10} reps`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onStartRestTimer(exercise.restSeconds || 60, exercise.name)
                        }
                        title="Start rest timer"
                        className="inline-flex items-center gap-1 text-[11px] font-stats font-semibold px-2.5 py-1 rounded-xl neu-btn text-[#F4F6FB]"
                      >
                        <Timer className="w-3 h-3 text-[#FF6B6B]" />
                        <span>Rest: {exercise.restLabel || `${exercise.restSeconds}s`}</span>
                      </button>
                    </div>

                    <p className="text-xs text-[#7C829D] leading-relaxed">{exercise.cue}</p>

                    {/* Set Table Header */}
                    <div className="grid grid-cols-[44px_1fr_1fr_48px] gap-2 text-[10px] font-semibold text-[#7C829D] px-1">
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
                                  borderColor: 'rgba(255, 62, 141, 0.28)',
                                }
                              : undefined
                          }
                        >
                          <span className="text-xs font-bold font-stats text-[#7C829D] text-center">
                            {setRow.setNumber}
                          </span>

                          <input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step={0.5}
                            placeholder="0"
                            aria-label={`${exercise.name} set ${setRow.setNumber} weight kg`}
                            value={setRow.weightKg === 0 ? '' : setRow.weightKg}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdateSet(currentDay.dayIndex, exercise.id, setRow.id, {
                                weightKg: val === '' ? 0 : Math.max(0, Number(val) || 0),
                              });
                            }}
                            className="w-full min-h-[40px] px-2.5 rounded-xl neu-inset neu-input text-center text-sm font-semibold font-stats"
                          />

                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            step={1}
                            placeholder="0"
                            aria-label={`${exercise.name} set ${setRow.setNumber} reps`}
                            value={setRow.reps === 0 ? '' : setRow.reps}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdateSet(currentDay.dayIndex, exercise.id, setRow.id, {
                                reps: val === '' ? 0 : Math.max(0, Math.round(Number(val) || 0)),
                              });
                            }}
                            className="w-full min-h-[40px] px-2.5 rounded-xl neu-inset neu-input text-center text-sm font-semibold font-stats"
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

                      <button
                        type="button"
                        onClick={() => onAddSet(currentDay.dayIndex, exercise.id)}
                        className="w-full min-h-[36px] rounded-xl neu-btn text-[11px] font-semibold text-[#7C829D] hover:text-[#F4F6FB] flex items-center justify-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#FF6B6B]" />
                        <span>Add Set</span>
                      </button>
                    </div>
                  </section>
                </StaggerCard>
              );
            })}

            {/* 4B. Dedicated Cardio Finisher Card */}
            {currentDay.cardioFinisher && (
              <StaggerCard index={currentDay.exercises.length + 1}>
                <section
                  className="neu-card p-4 space-y-3"
                  style={
                    currentDay.cardioFinisher.completed
                      ? {
                          borderColor: 'rgba(255, 62, 141, 0.35)',
                        }
                      : undefined
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center text-[#F4F6FB] neu-inset-sm"
                        style={
                          currentDay.cardioFinisher.completed
                            ? {
                                background: NEU_PALETTE.primaryGradient,
                                boxShadow: '0 0 12px rgba(255, 62, 141, 0.35)',
                              }
                            : undefined
                        }
                      >
                        <Activity
                          className="w-4 h-4"
                          style={{
                            color: currentDay.cardioFinisher.completed
                              ? '#F4F6FB'
                              : NEU_PALETTE.yellow,
                          }}
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="neu-section-label font-semibold block">
                          {currentDay.cardioFinisher.label || 'Cardio Finisher'}
                        </span>
                        <h3 className="text-base font-bold text-[#F4F6FB] leading-snug mt-0.5">
                          {currentDay.cardioFinisher.name}
                        </h3>
                        <p className="text-xs text-[#7C829D] mt-0.5">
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

            {/* 4C. Daily Step Goal Note */}
            {currentDay.dailyGoal && (
              <StaggerCard index={currentDay.exercises.length + 2}>
                <section className="neu-card p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center neu-inset-sm text-[#FFD15C]">
                      <Footprints className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="neu-section-label font-semibold block">
                        Daily Goal
                      </span>
                      <p className="text-sm font-bold text-[#F4F6FB] leading-snug mt-0.5">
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
                className="w-full min-h-[54px] rounded-2xl text-sm font-bold text-[#F4F6FB] flex items-center justify-center gap-2 neu-btn-primary"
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
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-[#0B0C11]/84 backdrop-blur-sm p-5"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ scale: 0.92, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 16 }}
              className="w-full max-w-[360px] neu-card p-6 text-center space-y-4 relative overflow-hidden"
              style={{
                boxShadow:
                  '10px 10px 26px #0D0E14, -8px -8px 22px #252838, 0 0 32px rgba(255, 62, 141, 0.25)',
              }}
            >
              <div className="flex justify-center">
                <motion.div
                  initial={{ scale: 0.7 }}
                  animate={{ scale: [0.9, 1.08, 1] }}
                  transition={{ duration: 0.45 }}
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-[#F4F6FB] neu-btn-primary"
                >
                  <Trophy className="w-8 h-8" />
                </motion.div>
              </div>

              <div className="space-y-1.5">
                <h2 className="font-display text-xl font-bold text-[#F4F6FB]">Session Locked In</h2>
                <p className="text-xs text-[#7C829D] leading-relaxed">
                  {user.name.split(/\s+/)[0]}, {currentDay.title} is logged. Your streak is now{' '}
                  <span className="font-stats font-bold text-[#F4F6FB]">{user.streakDays} days</span> and your Squad
                  feed has been updated.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="p-3 rounded-2xl neu-inset-sm">
                  <p className="text-[10px] text-[#7C829D]">
                    {currentDay.isRestDay ? 'Recovery Items' : 'Sets Logged'}
                  </p>
                  <p className="text-base font-bold font-stats text-[#F4F6FB] mt-0.5">
                    {currentDay.isRestDay
                      ? `${warmupDone}/${warmupTotal}`
                      : `${completedSets}/${totalSets}`}
                  </p>
                </div>
                <div className="p-3 rounded-2xl neu-inset-sm">
                  <p className="text-[10px] text-[#7C829D]">Active Streak</p>
                  <p className="text-base font-bold font-stats neu-text-gradient mt-0.5">
                    {user.streakDays} Days
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCelebrationOpen(false)}
                className="w-full min-h-[48px] rounded-2xl text-sm font-semibold text-[#F4F6FB] flex items-center justify-center gap-1.5 neu-btn-primary"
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
