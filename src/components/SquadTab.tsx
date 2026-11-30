import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Check,
  ChevronRight,
  Clock,
  Dumbbell,
  Flame,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  UserMinus,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { ThemeTokens, UserProfile } from '../types/kinetix';
import {
  calculateSleepTargetHours,
  calculateStepTarget,
  calculateWaterTargetMl,
  getShortGoalLabel,
  NEU_PALETTE,
  resolveTheme,
} from '../services/theme';
import { getTodaySplitDayIndex } from '../services/db';
import {
  fetchDiscoverableSupabaseAthletes,
  refreshSquadLiveStatuses,
  searchSupabaseAthletes,
} from '../services/supabaseSync';
import { AthleteAvatar } from './AthleteAvatar';
import { NeuDumbbellLoader, NeuSkeletonCards, StaggerCard } from './NeuMotion';

interface SquadTabProps {
  activeUser: UserProfile;
  allUsers: UserProfile[];
  theme: ThemeTokens;
  onSendHype: (targetUserId: string) => void;
  onToggleSquadMember: (friendId: string) => void;
  onSyncRemoteUsers?: (users: UserProfile[]) => void;
  onSupabaseError?: (error: string | null) => void;
}

export function SquadTab({
  activeUser,
  allUsers,
  theme,
  onSendHype,
  onToggleSquadMember,
  onSyncRemoteUsers,
  onSupabaseError,
}: SquadTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFriendId, setSelectedFriendId] = useState<string | null>(null);
  const [searchingCloud, setSearchingCloud] = useState(false);
  const [remoteSearchResults, setRemoteSearchResults] = useState<UserProfile[] | null>(null);
  const [discoverableCloudUsers, setDiscoverableCloudUsers] = useState<UserProfile[]>([]);

  const todayIdx = getTodaySplitDayIndex();
  const [loadingDiscover, setLoadingDiscover] = useState<boolean>(true);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const loadLiveDirectory = () => {
    setLoadingDiscover(true);
    setCloudError(null);

    fetchDiscoverableSupabaseAthletes(activeUser.id)
      .then(({ results, error }) => {
        if (error) {
          setCloudError(error);
          onSupabaseError?.(error);
        } else {
          onSupabaseError?.(null);
        }
        setDiscoverableCloudUsers(results);
        if (results.length > 0) {
          onSyncRemoteUsers?.(results);
        }
      })
      .finally(() => {
        setLoadingDiscover(false);
      });
  };

  // Fetch live Supabase profiles & today's daily_logs on mount and refresh Squad members
  useEffect(() => {
    let cancelled = false;
    setLoadingDiscover(true);
    setCloudError(null);

    fetchDiscoverableSupabaseAthletes(activeUser.id)
      .then(({ results, error }) => {
        if (cancelled) return;
        if (error) {
          setCloudError(error);
          onSupabaseError?.(error);
        } else {
          onSupabaseError?.(null);
        }
        setDiscoverableCloudUsers(results);
        if (results.length > 0) {
          onSyncRemoteUsers?.(results);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDiscover(false);
      });

    if (activeUser.squadIds.length > 0) {
      refreshSquadLiveStatuses(activeUser.squadIds).then(({ users, error }) => {
        if (cancelled) return;
        if (error) {
          setCloudError(error);
          onSupabaseError?.(error);
        }
        if (users.length > 0) {
          onSyncRemoteUsers?.(users);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [activeUser.id, activeUser.squadIds.join(',')]);

  // Query Supabase profiles + daily_logs live when user types in search bar
  useEffect(() => {
    const clean = searchQuery.trim();
    if (!clean) {
      setRemoteSearchResults(null);
      setSearchingCloud(false);
      return;
    }

    let cancelled = false;
    setSearchingCloud(true);
    setCloudError(null);

    const timer = setTimeout(async () => {
      const { results, error } = await searchSupabaseAthletes(clean, activeUser.id);
      if (!cancelled) {
        if (error) {
          setCloudError(error);
          onSupabaseError?.(error);
        } else {
          onSupabaseError?.(null);
        }
        setRemoteSearchResults(results);
        setSearchingCloud(false);
        if (results.length > 0) {
          onSyncRemoteUsers?.(results);
        }
      }
    }, 220);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, activeUser.id]);

  // Strictly exclude local demo-* profiles so only real Supabase database rows appear
  const cloudUsers = allUsers.filter((u) => !u.id.startsWith('demo-'));

  // Personal Squad Members
  const squadMembers = cloudUsers.filter((u) => activeUser.squadIds.includes(u.id));

  const cleanQuery = searchQuery.trim().toLowerCase();
  const searchResults = remoteSearchResults ?? [];

  const discoverSuggestions = discoverableCloudUsers.filter(
    (u) => !activeUser.squadIds.includes(u.id)
  );

  const rankedSquad = [...squadMembers].sort((a, b) => {
    if (a.dailyLog.workoutCompleted !== b.dailyLog.workoutCompleted) {
      return a.dailyLog.workoutCompleted ? -1 : 1;
    }
    return b.streakDays - a.streakDays;
  });

  const squadCompletedCount =
    squadMembers.filter((u) => u.dailyLog.workoutCompleted).length +
    (activeUser.dailyLog.workoutCompleted ? 1 : 0);
  const totalCircleCount = squadMembers.length + 1;

  const inspectedFriend =
    selectedFriendId && activeUser.squadIds.includes(selectedFriendId)
      ? allUsers.find((u) => u.id === selectedFriendId) ?? null
      : null;

  const getTodaySplitBadge = (athlete: UserProfile) => {
    const dayObj = athlete.split[todayIdx] ?? athlete.split[0];
    if (!dayObj) return 'Today: Training Session';
    if (dayObj.isRestDay) return 'Today: Active Recovery';
    const cleanTitle = dayObj.title.replace(/^Day\s+\d+:\s*/i, '');
    return `Today: ${cleanTitle}`;
  };

  return (
    <div className="px-4 pt-4 pb-36 space-y-4">
      {/* Top Summary Banner */}
      <StaggerCard index={0} className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h1 className="font-display text-xl font-extrabold text-[#F1F5F9]">Squad</h1>
          <span className="neu-section-label font-semibold">Squad Activity</span>
        </div>
        <section
          className="rounded-3xl p-5 neu-raised space-y-3"
          style={{
            boxShadow: `6px 6px 14px #14161B, -6px -6px 14px #2A2E38, 0 0 24px ${theme.glow}`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4" style={{ color: NEU_PALETTE.teal }} />
              <span className="neu-section-label font-semibold">Your Squad Circle</span>
            </div>
            <span className="text-xs font-stats text-[#94A3B8] px-2.5 py-0.5 rounded-xl neu-inset-sm">
              {squadMembers.length} Friends · You
            </span>
          </div>
          <h2 className="font-display text-lg font-extrabold text-[#F1F5F9] leading-snug text-balance">
            <span className="font-stats">{squadCompletedCount}</span> of <span className="font-stats">{totalCircleCount}</span> in Your Squad Crushed Today&apos;s Session
          </h2>
          <div className="w-full h-2.5 rounded-full neu-inset-sm overflow-hidden p-0.5">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.round((squadCompletedCount / totalCircleCount) * 100)}%`,
                background: NEU_PALETTE.progressGradient,
              }}
            />
          </div>
        </section>
      </StaggerCard>

      {/* Add Friends Search & Discovery */}
      <StaggerCard index={1}>
        <section className="neu-raised rounded-3xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4" style={{ color: NEU_PALETTE.coral }} />
              <h2 className="neu-section-label font-semibold">Add Friends</h2>
            </div>
            <span className="text-[10px] text-[#94A3B8]">Search by name or @username</span>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search athletes by name, @username, or ID..."
              aria-label="Add Friends search"
              className="w-full min-h-[46px] pl-10 pr-9 rounded-2xl text-xs neu-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear athlete search"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Search Results */}
          {cleanQuery && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-[#94A3B8]">
                  Search Results ({searchResults.length})
                </p>
                {searchingCloud && <NeuDumbbellLoader compact title="Syncing..." />}
              </div>
              {searchResults.length === 0 ? (
                searchingCloud ? (
                  <NeuSkeletonCards count={1} />
                ) : (
                  <p className="text-xs text-[#94A3B8] py-2">
                    No registered athlete matched &ldquo;{searchQuery}&rdquo;.
                  </p>
                )
              ) : (
                searchResults.map((candidate) => {
                  const isAdded = activeUser.squadIds.includes(candidate.id);
                  const cTheme = resolveTheme(candidate.gender);
                  return (
                    <div
                      key={candidate.id}
                      onClick={() => {
                        if (isAdded) setSelectedFriendId(candidate.id);
                      }}
                      className={`p-2.5 rounded-2xl neu-inset-sm flex items-center justify-between gap-2.5 transition-colors ${
                        isAdded ? 'cursor-pointer' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AthleteAvatar
                          name={candidate.name}
                          avatarUrl={candidate.avatarUrl}
                          gender={candidate.gender}
                          sizeClass="w-9 h-9"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-xs font-bold text-[#F1F5F9] truncate">{candidate.name}</p>
                            <span
                              className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap neu-raised-sm"
                              style={{ color: cTheme.secondary }}
                            >
                              {candidate.gender === 'female' ? 'Female' : 'Male'}
                            </span>
                            {isAdded && (
                              <span
                                className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap neu-raised-sm"
                                style={{
                                  color: candidate.dailyLog.workoutCompleted
                                    ? NEU_PALETTE.teal
                                    : '#94A3B8',
                                }}
                              >
                                {candidate.dailyLog.workoutCompleted ? 'Crushed It' : 'In Progress'}
                              </span>
                            )}
                          </div>
                          {isAdded ? (
                            <>
                              <p className="text-[10px] text-[#94A3B8] truncate mt-0.5">
                                <span style={{ color: cTheme.secondary }}>
                                  {getShortGoalLabel(candidate.goal)}
                                </span>{' '}
                                · {getTodaySplitBadge(candidate)}
                              </p>
                              <p className="text-[10px] text-[#94A3B8] truncate font-mono-tabular">
                                {candidate.dailyLog.waterMl}ml · {candidate.dailyLog.steps.toLocaleString()} steps ·{' '}
                                {candidate.dailyLog.sleepHours.toFixed(1)}h sleep
                              </p>
                            </>
                          ) : (
                            <p className="text-[10px] text-[#94A3B8] truncate mt-0.5">
                              Add as a friend to view workout progress
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSquadMember(candidate.id);
                        }}
                        className={`min-h-[38px] px-3 rounded-xl text-[11px] font-semibold flex items-center gap-1.5 shrink-0 ${
                          isAdded ? 'neu-btn text-[#94A3B8]' : 'neu-btn-primary text-[#F1F5F9]'
                        }`}
                        style={
                          isAdded
                            ? undefined
                            : {
                                background: NEU_PALETTE.primaryGradient,
                              }
                        }
                      >
                        {isAdded ? (
                          <>
                            <UserMinus className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>+ Add Friend</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Cloud Query Error Notice */}
          {cloudError && (
            <div className="px-3 py-2 rounded-xl neu-inset-sm border border-[#FF6B8B]/30 text-[11px] text-[#FF6B8B] flex items-center justify-between gap-2">
              <span className="truncate">Cloud query issue: {cloudError}</span>
              <button
                type="button"
                onClick={loadLiveDirectory}
                className="text-[10px] font-semibold underline shrink-0 text-[#F1F5F9]"
              >
                Retry
              </button>
            </div>
          )}

          {/* Registered Athletes Available to Add (auto-loaded from Supabase when search is empty) */}
          {!cleanQuery && loadingDiscover && discoverSuggestions.length === 0 && (
            <div className="pt-1 space-y-2.5">
              <NeuDumbbellLoader compact title="Loading registered athletes..." />
              <NeuSkeletonCards count={2} />
            </div>
          )}

          {!cleanQuery && discoverSuggestions.length > 0 && (
            <div className="pt-1 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-[#94A3B8]">
                  Registered Athletes ({discoverSuggestions.length})
                </p>
                <button
                  type="button"
                  onClick={loadLiveDirectory}
                  className="text-[10px] font-semibold text-[#94A3B8] hover:text-[#F1F5F9] transition-colors"
                >
                  Refresh Live
                </button>
              </div>
              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-0.5">
                {discoverSuggestions.map((candidate) => {
                  const cTheme = resolveTheme(candidate.gender);
                  return (
                    <div
                      key={candidate.id}
                      className="p-2.5 rounded-2xl neu-inset-sm flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AthleteAvatar
                          name={candidate.name}
                          avatarUrl={candidate.avatarUrl}
                          gender={candidate.gender}
                          sizeClass="w-9 h-9"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-bold text-[#F1F5F9] truncate">{candidate.name}</p>
                            <span
                              className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap neu-raised-sm"
                              style={{ color: cTheme.secondary }}
                            >
                              {candidate.gender === 'female' ? 'Female' : 'Male'}
                            </span>
                          </div>
                          <p className="text-[10px] text-[#94A3B8] truncate mt-0.5">
                            Add as a friend to view workout progress
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSquadMember(candidate.id);
                        }}
                        className="min-h-[36px] px-3 rounded-xl text-[11px] font-semibold text-[#F1F5F9] flex items-center gap-1 shrink-0 neu-btn-primary"
                        style={{ background: NEU_PALETTE.primaryGradient }}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Add Friend</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </StaggerCard>

      {/* Personal Squad Friends List */}
      {rankedSquad.length === 0 ? (
        <StaggerCard index={2}>
          <section className="neu-raised rounded-3xl p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#F1F5F9]">Your Squad List is Empty</p>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Search athletes above by name or @username to add training partners to your personal
              Squad.
            </p>
          </section>
        </StaggerCard>
      ) : (
        <div className="space-y-3">
          {rankedSquad.map((athlete, idx) => {
            const athleteTheme = resolveTheme(athlete.gender);

            const waterTarget = calculateWaterTargetMl(athlete.metrics.weightKg);
            const waterPct = Math.min(100, Math.round((athlete.dailyLog.waterMl / waterTarget) * 100));

            const stepTarget = calculateStepTarget(athlete.goal);
            const stepsPct = Math.min(100, Math.round((athlete.dailyLog.steps / stepTarget) * 100));

            const sleepTarget = calculateSleepTargetHours(athlete.gender);
            const sleepPct = Math.min(100, Math.round((athlete.dailyLog.sleepHours / sleepTarget) * 100));

            return (
              <StaggerCard key={athlete.id} index={idx + 2}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedFriendId(athlete.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedFriendId(athlete.id);
                    }
                  }}
                  className="w-full text-left neu-raised rounded-3xl p-4 space-y-3 transition-transform cursor-pointer active:scale-[0.99]"
                >
                  {/* Row 1: Avatar, Name, Streak, Physique Goal Badge & Status */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <AthleteAvatar
                        name={athlete.name}
                        avatarUrl={athlete.avatarUrl}
                        gender={athlete.gender}
                        sizeClass="w-11 h-11"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="text-sm font-bold text-[#F1F5F9] truncate">
                            {athlete.name}
                          </h2>
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold font-stats text-[#F1F5F9] shrink-0">
                            <Flame className="w-3.5 h-3.5" style={{ color: NEU_PALETTE.coral }} />
                            {athlete.streakDays}d
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-lg whitespace-nowrap neu-inset-sm"
                            style={{
                              color: athleteTheme.secondary,
                            }}
                          >
                            {getShortGoalLabel(athlete.goal)}
                          </span>
                          <span className="text-[10px] text-[#94A3B8] truncate">
                            {athlete.username}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Completion Status Badge */}
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                        athlete.dailyLog.workoutCompleted ? 'text-[#F1F5F9]' : 'neu-inset-sm text-[#94A3B8]'
                      }`}
                      style={
                        athlete.dailyLog.workoutCompleted
                          ? {
                              background: NEU_PALETTE.progressGradient,
                              boxShadow: '0 0 12px rgba(45, 212, 191, 0.28)',
                            }
                          : undefined
                      }
                    >
                      {athlete.dailyLog.workoutCompleted ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Crushed It</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" style={{ color: athleteTheme.secondary }} />
                          <span>In Progress</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Row 2: Current Training Split Day Badge */}
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl neu-inset-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <Dumbbell className="w-3.5 h-3.5 shrink-0" style={{ color: athleteTheme.secondary }} />
                      <span className="text-[11px] font-medium text-[#F1F5F9] truncate">
                        {getTodaySplitBadge(athlete)}
                      </span>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                  </div>

                  {/* Row 3: Mini Progress Bars for Water, Steps, Sleep */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-[#94A3B8]">Water</span>
                        <span className="font-mono-tabular font-semibold text-[#F1F5F9]">{waterPct}%</span>
                      </div>
                      <div className="h-2 rounded-full neu-inset-sm overflow-hidden p-[1px]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${waterPct}%`, backgroundColor: NEU_PALETTE.sky }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-[#94A3B8]">Steps</span>
                        <span className="font-mono-tabular font-semibold text-[#F1F5F9]">{stepsPct}%</span>
                      </div>
                      <div className="h-2 rounded-full neu-inset-sm overflow-hidden p-[1px]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${stepsPct}%`, backgroundColor: NEU_PALETTE.teal }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-[#94A3B8]">Sleep</span>
                        <span className="font-mono-tabular font-semibold text-[#F1F5F9]">{sleepPct}%</span>
                      </div>
                      <div className="h-2 rounded-full neu-inset-sm overflow-hidden p-[1px]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${sleepPct}%`, background: NEU_PALETTE.primaryGradient }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Row 4: Hype & Tap Hint */}
                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
                    <span className="text-[11px] text-[#94A3B8] font-mono-tabular">
                      {athlete.hypeReceived} hype · Tap card for full profile
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSendHype(athlete.id);
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl neu-btn text-xs font-semibold text-[#F1F5F9] flex items-center gap-1.5"
                    >
                      <Zap className="w-3.5 h-3.5" style={{ color: NEU_PALETTE.coral }} />
                      <span>Send Hype</span>
                    </button>
                  </div>
                </div>
              </StaggerCard>
            );
          })}
        </div>
      )}

      {/* Full Friend Athlete Profile & Progress Drawer / Modal */}
      <AnimatePresence>
        {inspectedFriend && (() => {
          const fTheme = resolveTheme(inspectedFriend.gender);
          const plannedTraining = inspectedFriend.weeklyHistory.filter((d) => !d.isRestDay);
          const completedTraining = plannedTraining.filter((d) => d.workoutCompleted).length;
          const consistencyRate =
            plannedTraining.length > 0
              ? Math.round((completedTraining / plannedTraining.length) * 100)
              : 100;

          const firstMeasure = inspectedFriend.bodyMeasurements[0];
          const latestMeasure =
            inspectedFriend.bodyMeasurements[inspectedFriend.bodyMeasurements.length - 1];
          const weightDelta =
            firstMeasure && latestMeasure
              ? Number((latestMeasure.weightKg - firstMeasure.weightKg).toFixed(1))
              : 0;

          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[10000] bg-[#14161B]/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
              role="dialog"
              aria-modal="true"
              onClick={() => setSelectedFriendId(null)}
            >
              <motion.div
                initial={{ y: 40, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 40, opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[406px] neu-raised rounded-3xl overflow-hidden flex flex-col max-h-[86vh]"
              >
                {/* Modal Header */}
                <div className="px-5 py-4 border-b border-white/[0.05] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AthleteAvatar
                      name={inspectedFriend.name}
                      avatarUrl={inspectedFriend.avatarUrl}
                      gender={inspectedFriend.gender}
                      sizeClass="w-12 h-12"
                    />
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-[#F1F5F9] truncate">
                        {inspectedFriend.name}
                      </h2>
                      <p className="text-xs text-[#94A3B8] truncate">
                        {inspectedFriend.username} ·{' '}
                        <span style={{ color: fTheme.secondary }}>
                          {inspectedFriend.goal}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFriendId(null)}
                    aria-label="Close athlete profile"
                    className="min-w-[40px] min-h-[40px] rounded-xl neu-btn flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Scrollable Body */}
                <div className="p-5 overflow-y-auto space-y-5">
                  {/* KPI Row: Weekly Consistency, Streak, Weight & Goal Progress */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-2xl neu-inset-sm">
                      <p className="text-[10px] text-[#94A3B8]">Consistency</p>
                      <p
                        className="text-lg font-bold font-mono-tabular mt-0.5"
                        style={{ color: NEU_PALETTE.teal }}
                      >
                        {consistencyRate}%
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">
                        {completedTraining}/{plannedTraining.length} sessions
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl neu-inset-sm">
                      <p className="text-[10px] text-[#94A3B8]">Current Streak</p>
                      <p className="text-lg font-bold font-mono-tabular text-[#F1F5F9] mt-0.5">
                        {inspectedFriend.streakDays}d
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">Active run</p>
                    </div>

                    <div className="p-3 rounded-2xl neu-inset-sm">
                      <p className="text-[10px] text-[#94A3B8]">Weight Shift</p>
                      <p className="text-lg font-bold font-mono-tabular text-[#F1F5F9] mt-0.5">
                        {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">
                        Now {inspectedFriend.metrics.weightKg} kg
                      </p>
                    </div>
                  </div>

                  {/* Weight / Goal Progress Summary */}
                  <div className="p-4 rounded-2xl neu-inset-sm space-y-1.5">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4" style={{ color: NEU_PALETTE.coral }} />
                      <h3 className="text-xs font-bold text-[#F1F5F9]">Physique &amp; Goal Progress</h3>
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">
                      Training on <span className="text-[#F1F5F9] font-semibold">{inspectedFriend.goal}</span> at{' '}
                      <span className="font-mono-tabular text-[#F1F5F9]">
                        {inspectedFriend.metrics.weightKg} kg
                      </span>{' '}
                      ({inspectedFriend.metrics.heightCm} cm).{' '}
                      {weightDelta !== 0
                        ? `Logged ${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg net shift across the last month.`
                        : 'Maintaining baseline body composition.'}
                    </p>
                  </div>

                  {/* Current 7-Day Training Split */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" style={{ color: NEU_PALETTE.teal }} />
                      <h3 className="text-xs font-bold text-[#F1F5F9]">Current 7-Day Training Split</h3>
                    </div>
                    <div className="space-y-1.5">
                      {inspectedFriend.split.map((day) => {
                        const isToday = day.dayIndex === todayIdx;
                        return (
                          <div
                            key={day.dayIndex}
                            className="px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs neu-inset-sm"
                            style={
                              isToday
                                ? {
                                    borderColor: 'rgba(45, 212, 191, 0.35)',
                                  }
                                : undefined
                            }
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-[#F1F5F9] mr-2">{day.dayLabel}</span>
                              <span className="text-[#94A3B8] truncate">
                                {day.title.replace(/^Day\s+\d+:\s*/i, '')}
                              </span>
                            </div>
                            {isToday && (
                              <span
                                className="text-[10px] font-bold whitespace-nowrap"
                                style={{ color: NEU_PALETTE.teal }}
                              >
                                Today
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Recent Completed Workouts */}
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <Dumbbell className="w-4 h-4" style={{ color: NEU_PALETTE.coral }} />
                      <h3 className="text-xs font-bold text-[#F1F5F9]">Recent Completed Workouts</h3>
                    </div>
                    {inspectedFriend.recentWorkouts.length === 0 ? (
                      <p className="text-xs text-[#94A3B8]">No recent workouts logged yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {inspectedFriend.recentWorkouts.map((rw) => (
                          <div
                            key={rw.id}
                            className="p-3 rounded-2xl neu-inset-sm flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#F1F5F9] truncate">{rw.title}</p>
                              <p className="text-[11px] text-[#94A3B8]">
                                {rw.dateLabel} · {rw.durationMin} min · {rw.setsCompleted} sets
                              </p>
                            </div>
                            <Check className="w-4 h-4 shrink-0" style={{ color: NEU_PALETTE.teal }} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Modal Footer Actions */}
                <div className="px-5 py-4 border-t border-white/[0.05] flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onSendHype(inspectedFriend.id);
                    }}
                    className="flex-1 min-h-[46px] rounded-2xl text-xs font-semibold text-[#F1F5F9] flex items-center justify-center gap-1.5 neu-btn-primary"
                    style={{
                      background: NEU_PALETTE.primaryGradient,
                    }}
                  >
                    <Zap className="w-4 h-4" />
                    <span>Send Hype</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleSquadMember(inspectedFriend.id);
                      setSelectedFriendId(null);
                    }}
                    className="min-h-[46px] px-4 rounded-2xl neu-btn text-xs font-semibold text-[#94A3B8] hover:text-[#F1F5F9] flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
