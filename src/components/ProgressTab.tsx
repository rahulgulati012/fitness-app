import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Moon,
  Plus,
  Ruler,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  DailyLogHistoryEntry,
  ThemeTokens,
  UserProfile,
} from '../types/kinetix';
import {
  calculateSleepTargetHours,
  calculateStepTarget,
  calculateWaterTargetMl,
  NEU_PALETTE,
} from '../services/theme';
import { fetchUserExerciseLogsHistory } from '../services/supabaseSync';
import { NeuDumbbellLoader, NeuProgressTrack, StaggerCard } from './NeuMotion';

interface ProgressTabProps {
  user: UserProfile;
  theme: ThemeTokens;
  onLogMeasurements: (entry: {
    weightKg: number;
    waistCm: number;
    hipCm: number;
    chestCm: number;
  }) => void;
}

type PhysiqueMetricKey = 'weightKg' | 'waistCm' | 'hipCm' | 'chestCm';

const METRIC_META: Record<
  PhysiqueMetricKey,
  { label: string; unit: string; shortLabel: string }
> = {
  weightKg: { label: 'Body Weight', unit: 'kg', shortLabel: 'Weight' },
  waistCm: { label: 'Waist', unit: 'cm', shortLabel: 'Waist' },
  hipCm: { label: 'Glutes / Hip', unit: 'cm', shortLabel: 'Hips' },
  chestCm: { label: 'Chest / Shoulders', unit: 'cm', shortLabel: 'Chest' },
};

export function ProgressTab({
  user,
  onLogMeasurements,
}: ProgressTabProps) {
  const [sectionTab, setSectionTab] = useState<'analytics' | 'logs'>('analytics');
  const [activeMetric, setActiveMetric] = useState<PhysiqueMetricKey>('weightKg');
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null);
  const [logModalOpen, setLogModalOpen] = useState(false);

  const [exerciseLogsHistory, setExerciseLogsHistory] = useState<DailyLogHistoryEntry[]>([]);
  const [loadingExerciseLogs, setLoadingExerciseLogs] = useState(false);
  const [exerciseLogsError, setExerciseLogsError] = useState<string | null>(null);
  const [expandedDateKey, setExpandedDateKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (exerciseLogsHistory.length === 0) {
      setLoadingExerciseLogs(true);
    }
    setExerciseLogsError(null);

    fetchUserExerciseLogsHistory(user)
      .then(({ entries, error }) => {
        if (cancelled) return;
        if (error) {
          setExerciseLogsError(error);
        }
        setExerciseLogsHistory(entries);
        setExpandedDateKey((prev) => prev ?? entries[0]?.dateKey ?? null);
      })
      .finally(() => {
        if (!cancelled) setLoadingExerciseLogs(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  const latestMeasurement =
    user.bodyMeasurements[user.bodyMeasurements.length - 1] ?? {
      weightKg: user.metrics.weightKg,
      waistCm: user.gender === 'female' ? 65 : 81,
      hipCm: user.gender === 'female' ? 95 : 98,
      chestCm: user.gender === 'female' ? 87 : 105,
    };

  const [formWeight, setFormWeight] = useState(latestMeasurement.weightKg);
  const [formWaist, setFormWaist] = useState(latestMeasurement.waistCm);
  const [formHip, setFormHip] = useState(latestMeasurement.hipCm);
  const [formChest, setFormChest] = useState(latestMeasurement.chestCm);

  const history = user.weeklyHistory;
  const avgSteps = Math.round(
    history.reduce((s, d) => s + d.steps, 0) / Math.max(1, history.length)
  );
  const avgWater = Math.round(
    history.reduce((s, d) => s + d.waterMl, 0) / Math.max(1, history.length)
  );
  const avgSleep = Number(
    (history.reduce((s, d) => s + d.sleepHours, 0) / Math.max(1, history.length)).toFixed(1)
  );
  const plannedWorkouts = history.filter((d) => !d.isRestDay).length;
  const completedWorkouts = history.filter((d) => !d.isRestDay && d.workoutCompleted).length;

  const stepTarget = calculateStepTarget(user.goal);
  const waterTarget = calculateWaterTargetMl(user.metrics.weightKg);
  const sleepTarget = calculateSleepTargetHours(user.gender);

  const points = user.bodyMeasurements;
  const values = points.map((p) => p[activeMetric]);
  const firstVal = values[0] ?? 0;
  const lastVal = values[values.length - 1] ?? 0;
  const netDelta = Number((lastVal - firstVal).toFixed(1));

  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const padding = Math.max(0.8, (maxVal - minVal) * 0.25);
  const yMin = minVal - padding;
  const yMax = maxVal + padding;

  const svgWidth = 340;
  const svgHeight = 148;
  const padX = 18;
  const padY = 18;
  const plotW = svgWidth - padX * 2;
  const plotH = svgHeight - padY * 2;

  const coords = points.map((pt, idx) => {
    const x =
      points.length === 1
        ? padX + plotW / 2
        : padX + (idx / (points.length - 1)) * plotW;
    const ratio = yMax === yMin ? 0.5 : (pt[activeMetric] - yMin) / (yMax - yMin);
    const y = padY + plotH - ratio * plotH;
    return { x, y, val: pt[activeMetric], dateLabel: pt.dateLabel };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`
      : '';

  const inspectedIdx =
    selectedPointIdx !== null && coords[selectedPointIdx]
      ? selectedPointIdx
      : coords.length - 1;
  const activeCoord = coords[inspectedIdx];

  const handleLogSubmit = (e: FormEvent) => {
    e.preventDefault();
    onLogMeasurements({
      weightKg: formWeight,
      waistCm: formWaist,
      hipCm: formHip,
      chestCm: formChest,
    });
    setSelectedPointIdx(null);
    setLogModalOpen(false);
  };

  const openLogModal = () => {
    setFormWeight(latestMeasurement.weightKg);
    setFormWaist(latestMeasurement.waistCm);
    setFormHip(latestMeasurement.hipCm);
    setFormChest(latestMeasurement.chestCm);
    setLogModalOpen(true);
  };

  return (
    <div className="px-4 pt-4 pb-36 space-y-4">
      {/* Header */}
      <StaggerCard index={0}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl font-bold text-[#F4F6FB]">Progress &amp; Analytics</h1>
            <p className="text-xs text-[#7C829D] mt-0.5">
              7-day recovery trends &amp; physique composition
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold font-stats neu-raised-sm">
            <Flame className="w-3.5 h-3.5 text-[#FF6B6B]" />
            <span className="neu-text-gradient">{user.streakDays}d Streak</span>
          </span>
        </div>
      </StaggerCard>

      {/* Sleek Segmented Section Toggle: Analytics vs Exercise Logs */}
      <StaggerCard index={0}>
        <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl neu-inset">
          <button
            type="button"
            onClick={() => setSectionTab('analytics')}
            className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              sectionTab === 'analytics'
                ? 'neu-raised-sm text-[#F4F6FB]'
                : 'text-[#7C829D] hover:text-[#F4F6FB]'
            }`}
          >
            <Activity
              className="w-3.5 h-3.5"
              style={{ color: sectionTab === 'analytics' ? NEU_PALETTE.yellow : '#7C829D' }}
            />
            <span>Analytics</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('logs')}
            className={`min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              sectionTab === 'logs'
                ? 'neu-raised-sm text-[#F4F6FB]'
                : 'text-[#7C829D] hover:text-[#F4F6FB]'
            }`}
          >
            <ClipboardList
              className="w-3.5 h-3.5"
              style={{ color: sectionTab === 'logs' ? NEU_PALETTE.coral : '#7C829D' }}
            />
            <span>Exercise Logs</span>
            {exerciseLogsHistory.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-stats neu-inset-sm text-[#FFD15C]">
                {exerciseLogsHistory.length}
              </span>
            )}
          </button>
        </div>
      </StaggerCard>

      {sectionTab === 'analytics' ? (
        <>
          {/* A. Weekly Averages Summary Strip */}
          <StaggerCard index={1}>
            <section className="grid grid-cols-2 gap-3">
          <div className="neu-card p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#7C829D]">Avg Daily Steps</span>
              <Footprints className="w-3.5 h-3.5 text-[#FFD15C]" />
            </div>
            <p className="text-xl font-bold font-stats text-[#F4F6FB]">
              {avgSteps.toLocaleString()}
            </p>
            <p className="text-[10px] text-[#7C829D]">
              Target {(stepTarget / 1000).toFixed(1)}k / day
            </p>
          </div>

          <div className="neu-card p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#7C829D]">Avg Water Intake</span>
              <Droplets className="w-3.5 h-3.5 text-[#FF6B6B]" />
            </div>
            <p className="text-xl font-bold font-stats text-[#F4F6FB]">
              {avgWater.toLocaleString()} <span className="text-xs font-normal font-body text-[#7C829D]">ml</span>
            </p>
            <p className="text-[10px] text-[#7C829D]">
              Target {waterTarget.toLocaleString()} ml
            </p>
          </div>

          <div className="neu-card p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#7C829D]">Avg Sleep</span>
              <Moon className="w-3.5 h-3.5 text-[#FF3E8D]" />
            </div>
            <p className="text-xl font-bold font-stats text-[#F4F6FB]">
              {avgSleep.toFixed(1)} <span className="text-xs font-normal font-body text-[#7C829D]">hrs</span>
            </p>
            <p className="text-[10px] text-[#7C829D]">
              Target {sleepTarget.toFixed(1)} hrs
            </p>
          </div>

          <div className="neu-card p-4 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#7C829D]">Workouts Done</span>
              <Dumbbell className="w-3.5 h-3.5 text-[#FFD15C]" />
            </div>
            <p className="text-xl font-bold font-stats text-[#F4F6FB]">
              {completedWorkouts} / {plannedWorkouts}{' '}
              <span className="text-xs font-normal font-body text-[#7C829D]">Days</span>
            </p>
            <NeuProgressTrack
              percent={
                plannedWorkouts > 0
                  ? Math.round((completedWorkouts / plannedWorkouts) * 100)
                  : 0
              }
              heightClass="h-1.5"
            />
            <p className="text-[10px] text-[#7C829D]">
              {plannedWorkouts > 0
                ? `${Math.round((completedWorkouts / plannedWorkouts) * 100)}% adherence`
                : 'Active week'}
            </p>
          </div>
        </section>
      </StaggerCard>

      {/* B. Body Weight & Physique Change Graph */}
      <StaggerCard index={2}>
        <section className="neu-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#FF6B6B]" />
                <h2 className="neu-section-label font-semibold">Body Weight &amp; Physique</h2>
              </div>
              {activeCoord && (
                <p className="text-xs text-[#7C829D] mt-1">
                  {activeCoord.dateLabel}:{' '}
                  <span className="font-stats font-bold text-[#F4F6FB]">
                    {activeCoord.val} {METRIC_META[activeMetric].unit}
                  </span>
                </p>
              )}
            </div>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold font-stats whitespace-nowrap shrink-0 neu-inset-sm text-[#FFD15C]">
              {netDelta <= 0 ? (
                <TrendingDown className="w-3.5 h-3.5" />
              ) : (
                <TrendingUp className="w-3.5 h-3.5" />
              )}
              <span>
                {netDelta > 0 ? `+${netDelta}` : netDelta} {METRIC_META[activeMetric].unit} this month
              </span>
            </span>
          </div>

          {/* Metric Switcher */}
          <div className="grid grid-cols-4 gap-1 p-1.5 rounded-2xl neu-inset">
            {(Object.keys(METRIC_META) as PhysiqueMetricKey[]).map((key) => {
              const active = activeMetric === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setActiveMetric(key);
                    setSelectedPointIdx(null);
                  }}
                  className={`min-h-[34px] rounded-xl text-[11px] font-semibold transition-all whitespace-nowrap ${
                    active ? 'neu-raised-sm text-[#F4F6FB]' : 'text-[#7C829D] hover:text-[#F4F6FB]'
                  }`}
                >
                  {METRIC_META[key].shortLabel}
                </button>
              );
            })}
          </div>

          {/* Interactive SVG Area / Line Chart */}
          <div className="relative rounded-2xl neu-inset-sm p-2.5">
            <svg
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="w-full h-[155px] overflow-visible"
              role="img"
              aria-label={`${METRIC_META[activeMetric].label} progression chart`}
            >
              <defs>
                <linearGradient id="physique-area-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF3E8D" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#FFD15C" stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="physique-line-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#FFD15C" />
                  <stop offset="50%" stopColor="#FF6B6B" />
                  <stop offset="100%" stopColor="#FF3E8D" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75].map((t) => {
                const y = padY + plotH * t;
                return (
                  <line
                    key={t}
                    x1={padX}
                    x2={svgWidth - padX}
                    y1={y}
                    y2={y}
                    stroke="rgba(124,130,157,0.16)"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#physique-area-grad)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="url(#physique-line-grad)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ filter: 'drop-shadow(0 0 6px rgba(255, 62, 141, 0.4))' }}
                />
              )}

              {coords.map((pt, idx) => {
                const isSelected = idx === inspectedIdx;
                return (
                  <g
                    key={pt.dateLabel + idx}
                    className="cursor-pointer"
                    onClick={() => setSelectedPointIdx(idx)}
                  >
                    <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                    {isSelected && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r="8"
                        fill="rgba(255, 62, 141, 0.25)"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5 : 3.8}
                      fill={isSelected ? '#F4F6FB' : '#FFD15C'}
                      stroke="#FF3E8D"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={svgHeight - 2}
                      textAnchor="middle"
                      className="fill-[#7C829D] text-[9px] font-medium"
                    >
                      {pt.dateLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Latest Measurement Snapshot + CTA */}
          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="p-2.5 rounded-2xl neu-inset-sm">
              <p className="text-[10px] text-[#7C829D]">Waist</p>
              <p className="text-xs font-bold font-stats text-[#F4F6FB] mt-0.5">
                {latestMeasurement.waistCm} cm
              </p>
            </div>
            <div className="p-2.5 rounded-2xl neu-inset-sm">
              <p className="text-[10px] text-[#7C829D]">Hips</p>
              <p className="text-xs font-bold font-stats text-[#F4F6FB] mt-0.5">
                {latestMeasurement.hipCm} cm
              </p>
            </div>
            <div className="p-2.5 rounded-2xl neu-inset-sm">
              <p className="text-[10px] text-[#7C829D]">Chest</p>
              <p className="text-xs font-bold font-stats text-[#F4F6FB] mt-0.5">
                {latestMeasurement.chestCm} cm
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openLogModal}
            className="w-full min-h-[46px] rounded-2xl text-xs font-semibold text-[#F4F6FB] flex items-center justify-center gap-1.5 neu-btn-primary"
          >
            <Plus className="w-4 h-4" />
            <span>Log Today&apos;s Weight &amp; Measurements</span>
          </button>
        </section>
      </StaggerCard>

      {/* C. Weekly Recovery & Activity Trend Charts (Mon–Sun vs Target) */}
      <StaggerCard index={3}>
        <section className="neu-card p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#FFD15C]" />
              <h2 className="neu-section-label font-semibold">Weekly Recovery</h2>
            </div>
            <span className="text-[11px] text-[#7C829D]">Mon–Sun vs Target</span>
          </div>

          <WeeklyBarTrend
            title="Daily Steps"
            unit=""
            target={stepTarget}
            targetLabel={`Target ${stepTarget.toLocaleString()}`}
            data={history.map((d) => ({ label: d.dayLabel, value: d.steps }))}
            maxScale={Math.max(stepTarget * 1.25, ...history.map((d) => d.steps), 1000)}
            formatVal={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))}
          />

          <WeeklyBarTrend
            title="Water Intake"
            unit="ml"
            target={waterTarget}
            targetLabel={`Target ${waterTarget.toLocaleString()} ml`}
            data={history.map((d) => ({ label: d.dayLabel, value: d.waterMl }))}
            maxScale={Math.max(waterTarget * 1.2, ...history.map((d) => d.waterMl), 500)}
            formatVal={(v) => `${(v / 1000).toFixed(1)}L`}
          />

          <WeeklyBarTrend
            title="Sleep Duration"
            unit="h"
            target={sleepTarget}
            targetLabel={`Target ${sleepTarget.toFixed(1)} hrs`}
            data={history.map((d) => ({ label: d.dayLabel, value: d.sleepHours }))}
            maxScale={10}
            formatVal={(v) => `${v.toFixed(1)}h`}
          />
        </section>
      </StaggerCard>
        </>
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div>
              <h2 className="neu-section-label font-semibold">Permanent Training Archive</h2>
              <p className="text-xs text-[#7C829D] mt-0.5">
                Tap any date card to inspect sets, weights (kg) &amp; reps
              </p>
            </div>
            <span className="text-[11px] font-stats text-[#7C829D]">
              {exerciseLogsHistory.length} Days
            </span>
          </div>

          {exerciseLogsError && (
            <div className="neu-card p-3.5 border border-[#FF3E8D]/35 text-xs text-[#FF6B6B]">
              {exerciseLogsError}
            </div>
          )}

          {loadingExerciseLogs && exerciseLogsHistory.length === 0 ? (
            <div className="neu-card p-6 flex items-center justify-center">
              <NeuDumbbellLoader compact title="Loading exercise logs..." />
            </div>
          ) : exerciseLogsHistory.length === 0 ? (
            <div className="neu-card p-6 text-center space-y-1.5">
              <p className="text-sm font-semibold text-[#F4F6FB]">No Exercise Logs Yet</p>
              <p className="text-xs text-[#7C829D]">
                Log weights and reps in the Workout tab and they will appear here permanently.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {exerciseLogsHistory.map((entry, idx) => {
                const isExpanded = expandedDateKey === entry.dateKey;
                const cleanSplitTitle = entry.splitName.replace(/^Day\s+\d+:\s*/i, '');
                const totalSets = entry.exercises.reduce((s, ex) => s + ex.sets.length, 0);
                const doneSets = entry.exercises.reduce(
                  (s, ex) => s + ex.sets.filter((st) => st.completed).length,
                  0
                );
                const loggedVolumeKg = Math.round(
                  entry.exercises.reduce(
                    (s, ex) =>
                      s +
                      ex.sets.reduce(
                        (ss, st) =>
                          ss + (st.completed || st.weightKg > 0 ? st.weightKg * st.reps : 0),
                        0
                      ),
                    0
                  )
                );

                return (
                  <StaggerCard key={entry.dateKey} index={Math.min(idx + 1, 6)}>
                    <div className="neu-card overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDateKey((prev) =>
                            prev === entry.dateKey ? null : entry.dateKey
                          )
                        }
                        className="w-full p-4 flex items-center justify-between gap-3 text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-full shrink-0 flex items-center justify-center neu-inset-sm"
                            style={
                              entry.workoutCompleted || (totalSets > 0 && doneSets === totalSets)
                                ? {
                                    background: NEU_PALETTE.primaryGradient,
                                    boxShadow: '0 0 12px rgba(255, 62, 141, 0.3)',
                                  }
                                : undefined
                            }
                          >
                            {entry.workoutCompleted || (totalSets > 0 && doneSets === totalSets) ? (
                              <Check className="w-4 h-4 text-[#F4F6FB]" />
                            ) : (
                              <Dumbbell className="w-4 h-4 text-[#FF6B6B]" />
                            )}
                          </div>

                          <div className="min-w-0">
                            <span className="neu-section-label font-semibold block">
                              <span className="font-stats">{entry.dateKey}</span>
                              {loggedVolumeKg > 0 && (
                                <>
                                  {' '}
                                  · <span className="font-stats">{loggedVolumeKg.toLocaleString()} kg vol</span>
                                </>
                              )}
                            </span>
                            <h3 className="text-sm font-bold text-[#F4F6FB] leading-snug truncate mt-0.5">
                              {entry.dayLabel} — {cleanSplitTitle}
                            </h3>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold font-stats neu-inset-sm text-[#FFD15C]">
                            {totalSets > 0 ? `${doneSets}/${totalSets}` : entry.workoutCompleted ? 'Done' : 'Rest'}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-[#7C829D]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#7C829D]" />
                          )}
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden border-t border-white/[0.04]"
                          >
                            <div className="p-4 pt-3 space-y-3">
                              {entry.exercises.length === 0 ? (
                                <div className="p-3 rounded-2xl neu-inset-sm text-xs text-[#7C829D]">
                                  Active recovery / rest day logged.
                                </div>
                              ) : (
                                entry.exercises.map((ex) => {
                                  const exDoneSets = ex.sets.filter((s) => s.completed).length;
                                  const isExDone =
                                    ex.completed ||
                                    (ex.sets.length > 0 && exDoneSets === ex.sets.length);
                                  return (
                                    <div
                                      key={ex.exerciseId}
                                      className="p-3 rounded-2xl neu-inset-sm space-y-2"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <span className="neu-section-label font-semibold block">
                                            {ex.muscle}
                                          </span>
                                          <p className="text-xs font-bold text-[#F4F6FB] leading-snug mt-0.5">
                                            {ex.name}
                                          </p>
                                        </div>
                                        <span
                                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold font-stats shrink-0 ${
                                            isExDone
                                              ? 'neu-btn-primary text-[#F4F6FB]'
                                              : 'neu-raised-sm text-[#7C829D]'
                                          }`}
                                        >
                                          {isExDone && <Check className="w-2.5 h-2.5" />}
                                          <span>
                                            {exDoneSets}/{ex.sets.length} sets
                                          </span>
                                        </span>
                                      </div>

                                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                        {ex.sets.map((st) => (
                                          <div
                                            key={st.setId}
                                            className="px-2.5 py-1.5 rounded-xl bg-[#1B1D29]/80 border border-white/[0.03] flex items-center justify-between gap-1.5 text-[11px]"
                                          >
                                            <span className="font-stats font-semibold text-[#7C829D]">
                                              S{st.setNumber}
                                            </span>
                                            <span className="font-stats font-bold text-[#F4F6FB] tabular-nums">
                                              {st.weightKg}
                                              <span className="text-[9px] text-[#7C829D] font-normal ml-0.5">
                                                kg
                                              </span>
                                              {' × '}
                                              {st.reps}
                                            </span>
                                            {st.completed ? (
                                              <Check className="w-3 h-3 text-[#FFD15C] shrink-0" />
                                            ) : (
                                              <span className="w-1.5 h-1.5 rounded-full bg-[#7C829D]/40 shrink-0" />
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })
                              )}

                              {/* Daily Recovery Snapshot */}
                              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                                <div className="p-2 rounded-xl neu-inset-sm">
                                  <p className="text-[9px] text-[#7C829D] uppercase tracking-wider">
                                    Steps
                                  </p>
                                  <p className="text-xs font-bold font-stats text-[#F4F6FB] mt-0.5">
                                    {entry.steps.toLocaleString()}
                                  </p>
                                </div>
                                <div className="p-2 rounded-xl neu-inset-sm">
                                  <p className="text-[9px] text-[#7C829D] uppercase tracking-wider">
                                    Water
                                  </p>
                                  <p className="text-xs font-bold font-stats text-[#F4F6FB] mt-0.5">
                                    {entry.waterMl.toLocaleString()} ml
                                  </p>
                                </div>
                                <div className="p-2 rounded-xl neu-inset-sm">
                                  <p className="text-[9px] text-[#7C829D] uppercase tracking-wider">
                                    Sleep
                                  </p>
                                  <p className="text-xs font-bold font-stats text-[#F4F6FB] mt-0.5">
                                    {entry.sleepHours.toFixed(1)} hrs
                                  </p>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </StaggerCard>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Log Weight & Measurements Modal */}
      <AnimatePresence>
        {logModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] bg-[#0B0C11]/82 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
            role="dialog"
            aria-modal="true"
            onClick={() => setLogModalOpen(false)}
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[398px] neu-card p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#F4F6FB]">Log Today&apos;s Check-In</h3>
                  <p className="text-xs text-[#7C829D]">Updates your chart and hydration baseline</p>
                </div>
                <button
                  type="button"
                  onClick={() => setLogModalOpen(false)}
                  aria-label="Close measurement modal"
                  className="min-w-[38px] min-h-[38px] rounded-xl neu-btn flex items-center justify-center text-[#7C829D] hover:text-[#F4F6FB]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleLogSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="log-weight" className="text-[11px] text-[#7C829D] block">
                      Body Weight (kg)
                    </label>
                    <input
                      id="log-weight"
                      type="number"
                      step={0.1}
                      min={35}
                      max={200}
                      value={formWeight}
                      onChange={(e) => setFormWeight(Number(e.target.value) || 0)}
                      className="w-full min-h-[44px] px-3 rounded-2xl neu-input text-sm font-stats"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="log-waist" className="text-[11px] text-[#7C829D] block">
                      Waist (cm)
                    </label>
                    <input
                      id="log-waist"
                      type="number"
                      step={0.1}
                      min={40}
                      max={160}
                      value={formWaist}
                      onChange={(e) => setFormWaist(Number(e.target.value) || 0)}
                      className="w-full min-h-[44px] px-3 rounded-2xl neu-input text-sm font-stats"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="log-hip" className="text-[11px] text-[#7C829D] block">
                      Glutes / Hips (cm)
                    </label>
                    <input
                      id="log-hip"
                      type="number"
                      step={0.1}
                      min={50}
                      max={180}
                      value={formHip}
                      onChange={(e) => setFormHip(Number(e.target.value) || 0)}
                      className="w-full min-h-[44px] px-3 rounded-2xl neu-input text-sm font-stats"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="log-chest" className="text-[11px] text-[#7C829D] block">
                      Chest / Shoulders (cm)
                    </label>
                    <input
                      id="log-chest"
                      type="number"
                      step={0.1}
                      min={50}
                      max={180}
                      value={formChest}
                      onChange={(e) => setFormChest(Number(e.target.value) || 0)}
                      className="w-full min-h-[44px] px-3 rounded-2xl neu-input text-sm font-stats"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-2xl text-xs font-bold text-[#F4F6FB] flex items-center justify-center gap-1.5 neu-btn-primary"
                >
                  <span>Save Measurements</span>
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function WeeklyBarTrend({
  title,
  target,
  targetLabel,
  data,
  maxScale,
  formatVal,
}: {
  title: string;
  unit: string;
  target: number;
  targetLabel: string;
  data: { label: string; value: number }[];
  maxScale: number;
  formatVal: (v: number) => string;
}) {
  const targetPct = Math.min(95, Math.max(10, (target / maxScale) * 100));

  return (
    <div className="space-y-2 pt-2 border-t border-white/[0.04] first:border-t-0 first:pt-0">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#F4F6FB]">{title}</span>
        <span className="text-[11px] font-stats text-[#7C829D]">{targetLabel}</span>
      </div>

      <div className="relative h-24 pt-3 flex items-end justify-between gap-2">
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 border-t border-dashed border-[#7C829D]/35 pointer-events-none z-10"
          style={{ bottom: `calc(${targetPct}% * 0.72 + 18px)` }}
        />

        {data.map((d) => {
          const heightPct = Math.min(100, Math.max(6, (d.value / maxScale) * 100));
          const hitTarget = d.value >= target;
          return (
            <div key={d.label} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
              <span className="text-[9px] font-stats text-[#7C829D] leading-none">
                {formatVal(d.value)}
              </span>
              <div className="w-full h-[64px] rounded-xl neu-inset-sm flex items-end p-0.5 overflow-hidden">
                <div
                  className="w-full rounded-lg transition-all duration-500"
                  style={{
                    height: `${heightPct}%`,
                    background: NEU_PALETTE.primaryGradient,
                    opacity: hitTarget ? 1 : 0.62,
                    boxShadow: hitTarget ? '0 0 10px rgba(255, 62, 141, 0.35)' : undefined,
                  }}
                />
              </div>
              <span className="text-[10px] font-medium text-[#7C829D] leading-none">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
