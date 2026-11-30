import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Droplets,
  Dumbbell,
  Footprints,
  Moon,
  Plus,
  Ruler,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { ThemeTokens, UserProfile } from '../types/kinetix';
import {
  calculateSleepTargetHours,
  calculateStepTarget,
  calculateWaterTargetMl,
  NEU_PALETTE,
} from '../services/theme';
import { StaggerCard } from './NeuMotion';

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
  theme,
  onLogMeasurements,
}: ProgressTabProps) {
  const [activeMetric, setActiveMetric] = useState<PhysiqueMetricKey>('weightKg');
  const [selectedPointIdx, setSelectedPointIdx] = useState<number | null>(null);
  const [logModalOpen, setLogModalOpen] = useState(false);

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

  // 1. Weekly Averages Summary Calculations (last 7 days)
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

  // 2. Body Weight & Physique SVG Chart Math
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
            <h1 className="text-xl font-bold text-[#F1F5F9]">Progress &amp; Analytics</h1>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              7-day recovery trends &amp; physique composition
            </p>
          </div>
          <span
            className="px-3 py-1 rounded-xl text-[11px] font-semibold font-mono-tabular neu-inset-sm"
            style={{
              color: NEU_PALETTE.teal,
            }}
          >
            {user.streakDays}d Streak
          </span>
        </div>
      </StaggerCard>

      {/* A. Weekly Averages Summary Strip (4 Clean Stat Cards) */}
      <StaggerCard index={1}>
        <section className="grid grid-cols-2 gap-3">
          <div className="neu-raised rounded-3xl p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#94A3B8]">Avg Daily Steps</span>
              <Footprints className="w-3.5 h-3.5" style={{ color: NEU_PALETTE.teal }} />
            </div>
            <p className="text-xl font-bold font-mono-tabular text-[#F1F5F9]">
              {avgSteps.toLocaleString()}
            </p>
            <p className="text-[10px] text-[#94A3B8]">
              Target {(stepTarget / 1000).toFixed(1)}k / day
            </p>
          </div>

          <div className="neu-raised rounded-3xl p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#94A3B8]">Avg Water Intake</span>
              <Droplets className="w-3.5 h-3.5" style={{ color: NEU_PALETTE.sky }} />
            </div>
            <p className="text-xl font-bold font-mono-tabular text-[#F1F5F9]">
              {avgWater.toLocaleString()} <span className="text-xs font-normal text-[#94A3B8]">ml</span>
            </p>
            <p className="text-[10px] text-[#94A3B8]">
              Target {waterTarget.toLocaleString()} ml
            </p>
          </div>

          <div className="neu-raised rounded-3xl p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#94A3B8]">Avg Sleep</span>
              <Moon className="w-3.5 h-3.5" style={{ color: NEU_PALETTE.coral }} />
            </div>
            <p className="text-xl font-bold font-mono-tabular text-[#F1F5F9]">
              {avgSleep.toFixed(1)} <span className="text-xs font-normal text-[#94A3B8]">hrs</span>
            </p>
            <p className="text-[10px] text-[#94A3B8]">
              Target {sleepTarget.toFixed(1)} hrs
            </p>
          </div>

          <div className="neu-raised rounded-3xl p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-[#94A3B8]">Workouts Done</span>
              <Dumbbell className="w-3.5 h-3.5" style={{ color: NEU_PALETTE.magenta }} />
            </div>
            <p className="text-xl font-bold font-mono-tabular text-[#F1F5F9]">
              {completedWorkouts} / {plannedWorkouts}{' '}
              <span className="text-xs font-normal text-[#94A3B8]">Days</span>
            </p>
            <p className="text-[10px] text-[#94A3B8]">
              {plannedWorkouts > 0
                ? `${Math.round((completedWorkouts / plannedWorkouts) * 100)}% adherence`
                : 'Active week'}
            </p>
          </div>
        </section>
      </StaggerCard>

      {/* B. Body Weight & Physique Change Graph */}
      <StaggerCard index={2}>
        <section className="neu-raised rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4" style={{ color: NEU_PALETTE.coral }} />
                <h2 className="text-sm font-bold text-[#F1F5F9]">Body Weight &amp; Physique</h2>
              </div>
              {activeCoord && (
                <p className="text-xs text-[#94A3B8] mt-1">
                  {activeCoord.dateLabel}:{' '}
                  <span className="font-mono-tabular font-bold text-[#F1F5F9]">
                    {activeCoord.val} {METRIC_META[activeMetric].unit}
                  </span>
                </p>
              )}
            </div>

            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold font-mono-tabular whitespace-nowrap shrink-0 neu-inset-sm"
              style={{
                color: NEU_PALETTE.teal,
              }}
            >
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
                    active ? 'neu-raised-sm text-[#F1F5F9]' : 'text-[#94A3B8] hover:text-[#F1F5F9]'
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
                  <stop offset="0%" stopColor={NEU_PALETTE.coral} stopOpacity="0.38" />
                  <stop offset="100%" stopColor={NEU_PALETTE.teal} stopOpacity="0.02" />
                </linearGradient>
                <linearGradient id="physique-line-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor={NEU_PALETTE.coral} />
                  <stop offset="50%" stopColor={NEU_PALETTE.magenta} />
                  <stop offset="100%" stopColor={NEU_PALETTE.teal} />
                </linearGradient>
              </defs>

              {/* Subtle horizontal reference lines */}
              {[0.25, 0.5, 0.75].map((t) => {
                const y = padY + plotH * t;
                return (
                  <line
                    key={t}
                    x1={padX}
                    x2={svgWidth - padX}
                    y1={y}
                    y2={y}
                    stroke="rgba(148,163,184,0.14)"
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
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Interactive Data Points */}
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
                        fill="rgba(45, 212, 191, 0.25)"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5 : 3.8}
                      fill={isSelected ? '#F1F5F9' : NEU_PALETTE.teal}
                      stroke={NEU_PALETTE.coral}
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={svgHeight - 2}
                      textAnchor="middle"
                      className="fill-[#94A3B8] text-[9px] font-medium"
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
              <p className="text-[10px] text-[#94A3B8]">Waist</p>
              <p className="text-xs font-bold font-mono-tabular text-[#F1F5F9] mt-0.5">
                {latestMeasurement.waistCm} cm
              </p>
            </div>
            <div className="p-2.5 rounded-2xl neu-inset-sm">
              <p className="text-[10px] text-[#94A3B8]">Hips</p>
              <p className="text-xs font-bold font-mono-tabular text-[#F1F5F9] mt-0.5">
                {latestMeasurement.hipCm} cm
              </p>
            </div>
            <div className="p-2.5 rounded-2xl neu-inset-sm">
              <p className="text-[10px] text-[#94A3B8]">Chest</p>
              <p className="text-xs font-bold font-mono-tabular text-[#F1F5F9] mt-0.5">
                {latestMeasurement.chestCm} cm
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openLogModal}
            className="w-full min-h-[46px] rounded-2xl text-xs font-semibold text-[#F1F5F9] flex items-center justify-center gap-1.5 neu-btn-primary"
            style={{
              background: NEU_PALETTE.primaryGradient,
            }}
          >
            <Plus className="w-4 h-4" />
            <span>+ Log Today&apos;s Weight &amp; Measurements</span>
          </button>
        </section>
      </StaggerCard>

      {/* C. Weekly Recovery & Activity Trend Charts (Mon–Sun vs Target) */}
      <StaggerCard index={3}>
        <section className="neu-raised rounded-3xl p-5 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4" style={{ color: NEU_PALETTE.teal }} />
              <h2 className="text-sm font-bold text-[#F1F5F9]">Weekly Recovery &amp; Activity</h2>
            </div>
            <span className="text-[11px] text-[#94A3B8]">Mon–Sun vs Target</span>
          </div>

          {/* 1. Daily Steps Trend */}
          <WeeklyBarTrend
            title="Daily Steps"
            unit=""
            target={stepTarget}
            targetLabel={`Target ${stepTarget.toLocaleString()}`}
            data={history.map((d) => ({ label: d.dayLabel, value: d.steps }))}
            maxScale={Math.max(stepTarget * 1.25, ...history.map((d) => d.steps), 1000)}
            barColor={NEU_PALETTE.teal}
            secondaryColor={NEU_PALETTE.sky}
            formatVal={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v))}
          />

          {/* 2. Daily Water Intake Trend */}
          <WeeklyBarTrend
            title="Water Intake"
            unit="ml"
            target={waterTarget}
            targetLabel={`Target ${waterTarget.toLocaleString()} ml`}
            data={history.map((d) => ({ label: d.dayLabel, value: d.waterMl }))}
            maxScale={Math.max(waterTarget * 1.2, ...history.map((d) => d.waterMl), 500)}
            barColor={NEU_PALETTE.coral}
            secondaryColor={NEU_PALETTE.magenta}
            formatVal={(v) => `${(v / 1000).toFixed(1)}L`}
          />

          {/* 3. Daily Sleep Trend */}
          <WeeklyBarTrend
            title="Sleep Duration"
            unit="h"
            target={sleepTarget}
            targetLabel={`Target ${sleepTarget.toFixed(1)} hrs`}
            data={history.map((d) => ({ label: d.dayLabel, value: d.sleepHours }))}
            maxScale={10}
            barColor={NEU_PALETTE.teal}
            secondaryColor={NEU_PALETTE.sky}
            formatVal={(v) => `${v.toFixed(1)}h`}
          />
        </section>
      </StaggerCard>

      {/* Log Weight & Measurements Modal */}
      <AnimatePresence>
        {logModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] bg-[#14161B]/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
            role="dialog"
            aria-modal="true"
            onClick={() => setLogModalOpen(false)}
          >
            <motion.div
              initial={{ y: 36, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 36, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[398px] neu-raised rounded-3xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#F1F5F9]">Log Today&apos;s Check-In</h3>
                  <p className="text-xs text-[#94A3B8]">Updates your chart and hydration baseline</p>
                </div>
                <button
                  type="button"
                  onClick={() => setLogModalOpen(false)}
                  aria-label="Close measurement modal"
                  className="min-w-[38px] min-h-[38px] rounded-xl neu-btn flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleLogSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="log-weight" className="text-[11px] text-[#94A3B8] block">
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
                      className="w-full min-h-[44px] px-3 rounded-2xl neu-input text-sm font-mono-tabular"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="log-waist" className="text-[11px] text-[#94A3B8] block">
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
                      className="w-full min-h-[44px] px-3 rounded-2xl neu-input text-sm font-mono-tabular"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="log-hip" className="text-[11px] text-[#94A3B8] block">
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
                      className="w-full min-h-[44px] px-3 rounded-2xl neu-input text-sm font-mono-tabular"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="log-chest" className="text-[11px] text-[#94A3B8] block">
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
                      className="w-full min-h-[44px] px-3 rounded-2xl neu-input text-sm font-mono-tabular"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-2xl text-xs font-bold text-[#F1F5F9] flex items-center justify-center gap-1.5 neu-btn-primary"
                  style={{
                    background: theme.gradientCss,
                  }}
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
  barColor,
  secondaryColor,
  formatVal,
}: {
  title: string;
  unit: string;
  target: number;
  targetLabel: string;
  data: { label: string; value: number }[];
  maxScale: number;
  barColor: string;
  secondaryColor: string;
  formatVal: (v: number) => string;
}) {
  const targetPct = Math.min(95, Math.max(10, (target / maxScale) * 100));

  return (
    <div className="space-y-2 pt-2 border-t border-white/[0.04] first:border-t-0 first:pt-0">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-[#F1F5F9]">{title}</span>
        <span className="text-[11px] font-mono-tabular text-[#94A3B8]">{targetLabel}</span>
      </div>

      <div className="relative h-24 pt-3 flex items-end justify-between gap-2">
        {/* Dashed Target Line */}
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 border-t border-dashed border-[#94A3B8]/35 pointer-events-none z-10"
          style={{ bottom: `calc(${targetPct}% * 0.72 + 18px)` }}
        />

        {data.map((d) => {
          const heightPct = Math.min(100, Math.max(6, (d.value / maxScale) * 100));
          const hitTarget = d.value >= target;
          return (
            <div key={d.label} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
              <span className="text-[9px] font-mono-tabular text-[#94A3B8] leading-none">
                {formatVal(d.value)}
              </span>
              <div className="w-full h-[64px] rounded-xl neu-inset-sm flex items-end p-0.5 overflow-hidden">
                <div
                  className="w-full rounded-lg transition-all duration-500"
                  style={{
                    height: `${heightPct}%`,
                    background: hitTarget
                      ? `linear-gradient(180deg, ${secondaryColor} 0%, ${barColor} 100%)`
                      : `${barColor}66`,
                  }}
                />
              </div>
              <span className="text-[10px] font-medium text-[#94A3B8] leading-none">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
