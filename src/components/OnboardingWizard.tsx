import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Flame } from 'lucide-react';
import type {
  BioSchedule,
  BodyMetrics,
  Gender,
  MotivationVibe,
  PhysiqueGoal,
  UserProfile,
} from '../types/kinetix';
import {
  calculateBmi,
  calculateWaterTargetMl,
  resolveTheme,
} from '../services/theme';
import { FEMALE_GOALS, MALE_GOALS } from '../services/db';
import { generateAthleteBlueprint } from '../services/blueprintFallback';
import { NeuDumbbellLoader, StaggerCard } from './NeuMotion';

interface OnboardingWizardProps {
  initialEmail?: string;
  initialPassword?: string;
  onCancel: () => void;
  onComplete: (profileData: {
    name: string;
    email: string;
    password: string;
    gender: Gender;
    goal: PhysiqueGoal;
    metrics: BodyMetrics;
    schedule: BioSchedule;
    split: UserProfile['split'];
    quotes: string[];
    blueprintSource: 'gemini-2.5-flash' | 'kinetix-engine';
  }) => Promise<string | undefined | void> | void;
}

const VIBES: { title: MotivationVibe; preview: string }[] = [
  {
    title: 'Confident & Indulging',
    preview: 'Poised, magnetic, luxury self-mastery.',
  },
  {
    title: 'Unapologetic Hype',
    preview: 'High-voltage momentum and fierce energy.',
  },
  {
    title: 'Elite Discipline',
    preview: 'Clinical precision, tempo, and daily execution.',
  },
];

export function OnboardingWizard({
  initialEmail = '',
  initialPassword = '',
  onCancel,
  onComplete,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState(initialPassword || '');
  const [gender, setGender] = useState<Gender>('female');
  const [heightCm, setHeightCm] = useState(168);
  const [weightKg, setWeightKg] = useState(58);
  const [age, setAge] = useState(26);
  const [goal, setGoal] = useState<PhysiqueGoal>('Hourglass & Glute Sculpt');
  const [workoutTime, setWorkoutTime] = useState('18:00');
  const [wakeTime, setWakeTime] = useState('06:30');
  const [bedTime, setBedTime] = useState('22:30');
  const [vibe, setVibe] = useState<MotivationVibe>('Confident & Indulging');
  const [isGenerating, setIsGenerating] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);

  const theme = resolveTheme(gender);
  const goalCards = gender === 'female' ? FEMALE_GOALS : MALE_GOALS;
  const bmi = calculateBmi(heightCm, weightKg);
  const waterTarget = calculateWaterTargetMl(weightKg);

  const handleGenderChange = (nextGender: Gender) => {
    setGender(nextGender);
    if (nextGender === 'female') {
      setHeightCm(167);
      setWeightKg(58);
      setGoal('Hourglass & Glute Sculpt');
    } else {
      setHeightCm(181);
      setWeightKg(80);
      setGoal('V-Taper Aesthetic');
    }
  };

  const handleBack = () => {
    if (step === 1) {
      onCancel();
    } else {
      setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
    }
  };

  const handleNext = () => {
    setSignupError(null);
    if (step === 1) {
      if (!name.trim()) {
        setSignupError('Please enter your display name.');
        return;
      }
      if (!email.trim() || !email.includes('@')) {
        setSignupError('Enter a valid email address for your athlete account.');
        return;
      }
      if (password.trim().length < 6) {
        setSignupError('Password must be at least 6 characters.');
        return;
      }
    }
    if (step < 4) {
      setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
    }
  };

  const handleGenerate = async () => {
    const cleanName = name.trim() || 'Athlete';
    const cleanEmail =
      email.trim() ||
      `${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '')}@gymfreak.fit`;

    setSignupError(null);
    setIsGenerating(true);
    const metrics: BodyMetrics = { heightCm, weightKg, age };
    const schedule: BioSchedule = { workoutTime, wakeTime, bedTime, vibe };

    const result = await generateAthleteBlueprint({
      name: cleanName,
      gender,
      goal,
      metrics,
      schedule,
    });

    try {
      const err = await onComplete({
        name: cleanName,
        email: cleanEmail,
        password: password.trim().length >= 6 ? password.trim() : 'kinetix123',
        gender,
        goal,
        metrics,
        schedule,
        split: result.split,
        quotes: result.quotes,
        blueprintSource: result.source,
      });
      if (typeof err === 'string' && err) {
        setSignupError(err);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-5 pt-6 pb-8 relative overflow-hidden bg-[#1E2128]">
      {/* Live Gender-Adaptive Aura */}
      <div
        aria-hidden="true"
        className="absolute -top-24 left-1/2 -translate-x-1/2 w-[340px] h-[340px] rounded-full blur-[95px] opacity-40 pointer-events-none transition-all duration-500"
        style={{ background: theme.glow }}
      />

      <div className="relative z-10 space-y-6">
        {/* Top Progress Header */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleBack}
              className="min-h-[42px] px-3 rounded-xl neu-btn flex items-center gap-1.5 text-sm font-medium text-[#F1F5F9]"
            >
              <ArrowLeft className="w-4 h-4 text-[#94A3B8]" />
              <span>Back</span>
            </button>
            <span className="text-xs font-semibold text-[#94A3B8] font-stats px-3 py-1 rounded-xl neu-inset-sm">
              Step {step} of 4
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full neu-inset-sm overflow-hidden p-0.5">
            <motion.div
              className="h-full rounded-full"
              initial={false}
              animate={{ width: `${(step / 4) * 100}%` }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              style={{ background: 'linear-gradient(90deg, #2DD4BF 0%, #38BDF8 100%)' }}
            />
          </div>
        </div>

        {/* STEP 1: Identity & Gender */}
        {step === 1 && (
          <StaggerCard key="step-1" index={0} className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold leading-[1.25] text-[#F1F5F9] text-balance">
                Build your athlete profile
              </h1>
              <p className="text-sm text-[#94A3B8] mt-1">
                Your physiology calibrates your training split, theme, and recovery targets.
              </p>
            </div>

            <div className="neu-raised rounded-3xl p-5 space-y-4">
              <div className="space-y-2">
                <label htmlFor="athlete-name" className="text-xs font-semibold text-[#F1F5F9] block">
                  Display Name
                </label>
                <input
                  id="athlete-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Jordan Vance"
                  className="w-full min-h-[50px] px-4 rounded-2xl text-base font-medium neu-input"
                />
              </div>

              <div className="grid grid-cols-1 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="athlete-email" className="text-xs font-semibold text-[#F1F5F9] block">
                    Email (used for cloud sync &amp; sign-in)
                  </label>
                  <input
                    id="athlete-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="athlete@gymfreak.fit"
                    autoComplete="email"
                    className="w-full min-h-[46px] px-4 rounded-2xl text-sm neu-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="athlete-password" className="text-xs font-semibold text-[#F1F5F9] block">
                    Password (min 6 characters)
                  </label>
                  <input
                    id="athlete-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create password"
                    autoComplete="new-password"
                    className="w-full min-h-[46px] px-4 rounded-2xl text-sm neu-input"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <span className="text-xs font-semibold text-[#F1F5F9] block">
                  Physiological Profile &amp; Theme
                </span>
                <div className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    onClick={() => handleGenderChange('female')}
                    className="w-full min-h-[72px] p-4 rounded-2xl text-left neu-btn flex items-center justify-between"
                    style={
                      gender === 'female'
                        ? {
                            borderColor: 'rgba(255, 107, 139, 0.55)',
                            boxShadow:
                              '6px 6px 14px #14161B, -6px -6px 14px #2A2E38, 0 0 20px rgba(255, 107, 139, 0.2)',
                          }
                        : undefined
                    }
                  >
                    <div>
                      <p className="text-base font-semibold text-[#F1F5F9]">Female</p>
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        Coral Magenta · 8.5h hormonal recovery · Glute &amp; taper splits
                      </p>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        gender === 'female' ? 'text-[#F1F5F9]' : 'neu-inset-sm'
                      }`}
                      style={
                        gender === 'female'
                          ? { background: 'linear-gradient(135deg, #FF6B8B 0%, #C084FC 100%)' }
                          : undefined
                      }
                    >
                      {gender === 'female' && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleGenderChange('male')}
                    className="w-full min-h-[72px] p-4 rounded-2xl text-left neu-btn flex items-center justify-between"
                    style={
                      gender === 'male'
                        ? {
                            borderColor: 'rgba(45, 212, 191, 0.55)',
                            boxShadow:
                              '6px 6px 14px #14161B, -6px -6px 14px #2A2E38, 0 0 20px rgba(45, 212, 191, 0.2)',
                          }
                        : undefined
                    }
                  >
                    <div>
                      <p className="text-base font-semibold text-[#F1F5F9]">Male</p>
                      <p className="text-xs text-[#94A3B8] mt-0.5">
                        Teal Cyan · 8.0h CNS recovery · V-Taper &amp; hypertrophy splits
                      </p>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                        gender === 'male' ? 'text-[#F1F5F9]' : 'neu-inset-sm'
                      }`}
                      style={
                        gender === 'male'
                          ? { background: 'linear-gradient(135deg, #2DD4BF 0%, #38BDF8 100%)' }
                          : undefined
                      }
                    >
                      {gender === 'male' && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </StaggerCard>
        )}

        {/* STEP 2: Body Metrics */}
        {step === 2 && (
          <StaggerCard key="step-2" index={0} className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold leading-[1.25] text-[#F1F5F9] text-balance">
                Calibrate your metrics
              </h1>
              <p className="text-sm text-[#94A3B8] mt-1">
                Used to compute starter training loads and baseline hydration targets.
              </p>
            </div>

            <div className="neu-raised rounded-3xl p-5 space-y-6">
              {/* Height */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="slider-height" className="text-sm font-medium text-[#F1F5F9]">
                    Height
                  </label>
                  <span
                    className="px-3 py-1 rounded-xl text-xs font-semibold font-mono-tabular neu-inset-sm"
                    style={{ color: theme.secondary }}
                  >
                    {heightCm} cm
                  </span>
                </div>
                <input
                  id="slider-height"
                  type="range"
                  min={140}
                  max={210}
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="kinetix-slider"
                />
              </div>

              {/* Weight */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="slider-weight" className="text-sm font-medium text-[#F1F5F9]">
                    Weight
                  </label>
                  <span
                    className="px-3 py-1 rounded-xl text-xs font-semibold font-mono-tabular neu-inset-sm"
                    style={{ color: theme.secondary }}
                  >
                    {weightKg} kg
                  </span>
                </div>
                <input
                  id="slider-weight"
                  type="range"
                  min={40}
                  max={140}
                  step={0.5}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="kinetix-slider"
                />
              </div>

              {/* Age */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="slider-age" className="text-sm font-medium text-[#F1F5F9]">
                    Age
                  </label>
                  <span
                    className="px-3 py-1 rounded-xl text-xs font-semibold font-mono-tabular neu-inset-sm"
                    style={{ color: theme.secondary }}
                  >
                    {age} yrs
                  </span>
                </div>
                <input
                  id="slider-age"
                  type="range"
                  min={18}
                  max={70}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="kinetix-slider"
                />
              </div>

              {/* Live Calculation Footer */}
              <div className="pt-4 border-t border-white/[0.05] grid grid-cols-2 gap-4">
                <div className="p-3 rounded-2xl neu-inset-sm">
                  <p className="text-xs text-[#94A3B8]">Calculated BMI</p>
                  <p className="text-xl font-bold font-mono-tabular text-[#F1F5F9] mt-0.5">{bmi}</p>
                </div>
                <div className="p-3 rounded-2xl neu-inset-sm">
                  <p className="text-xs text-[#94A3B8]">Hydration Baseline</p>
                  <p
                    className="text-xl font-bold font-mono-tabular mt-0.5"
                    style={{ color: '#2DD4BF' }}
                  >
                    {waterTarget.toLocaleString()} ml
                  </p>
                </div>
              </div>
            </div>
          </StaggerCard>
        )}

        {/* STEP 3: Gender-Specific Physique Goal Cards */}
        {step === 3 && (
          <StaggerCard key="step-3" index={0} className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold leading-[1.25] text-[#F1F5F9] text-balance">
                Select your physique target
              </h1>
              <p className="text-sm text-[#94A3B8] mt-1">
                {gender === 'female'
                  ? 'Tailored female silhouettes & hormone-aligned volume.'
                  : 'Tailored male proportions & progressive overload mechanics.'}
              </p>
            </div>

            <div className="space-y-3">
              {goalCards.map((card) => {
                const selected = goal === card.title;
                return (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => setGoal(card.title)}
                    className="w-full p-4 rounded-3xl text-left neu-btn"
                    style={
                      selected
                        ? {
                            borderColor: theme.primary,
                            boxShadow: `6px 6px 14px #14161B, -6px -6px 14px #2A2E38, 0 0 22px ${theme.glow}`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <h3 className="text-base font-semibold text-[#F1F5F9]">{card.title}</h3>
                        <p className="text-xs text-[#94A3B8] leading-relaxed">{card.subtitle}</p>
                        <p className="text-[11px] font-medium pt-0.5" style={{ color: theme.secondary }}>
                          {card.focus}
                        </p>
                      </div>
                      <div
                        className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center mt-0.5 ${
                          selected ? 'text-[#F1F5F9]' : 'neu-inset-sm'
                        }`}
                        style={
                          selected
                            ? { background: theme.gradientCss }
                            : undefined
                        }
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </StaggerCard>
        )}

        {/* STEP 4: Bio-Rhythm & Daily Schedule */}
        {step === 4 && (
          <StaggerCard key="step-4" index={0} className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold leading-[1.25] text-[#F1F5F9] text-balance">
                Align your bio-rhythm
              </h1>
              <p className="text-sm text-[#94A3B8] mt-1">
                Schedule smart nudges and choose your coaching voice.
              </p>
            </div>

            <div className="neu-raised rounded-3xl p-5 space-y-5">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="space-y-1.5">
                  <label htmlFor="time-workout" className="text-[11px] font-medium text-[#94A3B8] block">
                    Workout
                  </label>
                  <input
                    id="time-workout"
                    type="time"
                    value={workoutTime}
                    onChange={(e) => setWorkoutTime(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 rounded-2xl text-xs font-mono-tabular neu-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="time-wake" className="text-[11px] font-medium text-[#94A3B8] block">
                    Wake-Up
                  </label>
                  <input
                    id="time-wake"
                    type="time"
                    value={wakeTime}
                    onChange={(e) => setWakeTime(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 rounded-2xl text-xs font-mono-tabular neu-input"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="time-bed" className="text-[11px] font-medium text-[#94A3B8] block">
                    Bedtime
                  </label>
                  <input
                    id="time-bed"
                    type="time"
                    value={bedTime}
                    onChange={(e) => setBedTime(e.target.value)}
                    className="w-full min-h-[44px] px-2.5 rounded-2xl text-xs font-mono-tabular neu-input"
                  />
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-white/[0.05]">
                <span className="text-xs font-semibold text-[#F1F5F9] block">
                  Motivation Vibe
                </span>
                <div className="space-y-2">
                  {VIBES.map((item) => {
                    const active = vibe === item.title;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => setVibe(item.title)}
                        className="w-full min-h-[54px] px-4 py-2.5 rounded-2xl text-left neu-btn flex items-center justify-between"
                        style={
                          active
                            ? {
                                borderColor: theme.primary,
                                boxShadow: `4px 4px 10px #14161B, -4px -4px 10px #2A2E38, 0 0 16px ${theme.glow}`,
                              }
                            : undefined
                        }
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#F1F5F9]">{item.title}</p>
                          <p className="text-xs text-[#94A3B8]">{item.preview}</p>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full shrink-0 flex items-center justify-center ${
                            active ? 'text-[#F1F5F9]' : 'neu-inset-sm'
                          }`}
                          style={active ? { background: theme.gradientCss } : undefined}
                        >
                          {active && <Check className="w-3 h-3" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </StaggerCard>
        )}
      </div>

      {/* Bottom Action CTA */}
      <div className="relative z-10 pt-6 space-y-2.5">
        {signupError && (
          <p className="text-xs text-[#FF6B8B] leading-relaxed px-1 text-center">
            {signupError}
          </p>
        )}
        {step < 4 ? (
          <button
            type="button"
            disabled={step === 1 && !name.trim()}
            onClick={handleNext}
            className="w-full min-h-[52px] rounded-2xl text-sm font-semibold text-[#F1F5F9] flex items-center justify-center gap-2 neu-btn-primary disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: theme.gradientCss,
            }}
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerate}
            className="w-full min-h-[52px] rounded-2xl text-sm font-semibold text-[#F1F5F9] flex items-center justify-center gap-2 neu-btn-primary disabled:opacity-80"
            style={{
              background: theme.gradientCss,
            }}
          >
            {isGenerating ? (
              <NeuDumbbellLoader compact title="Architecting 7-Day Blueprint..." />
            ) : (
              <>
                <Flame className="w-4 h-4" />
                <span>Generate My Blueprint</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
