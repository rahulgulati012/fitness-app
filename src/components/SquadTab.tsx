import { useEffect, useRef, useState } from 'react';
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
import { supabase } from '../lib/supabase';
import {
  calculateSleepTargetHours,
  calculateStepTarget,
  calculateWaterTargetMl,
  getShortGoalLabel,
  NEU_PALETTE,
} from '../services/theme';
import { getTodaySplitDayIndex } from '../services/db';
import {
  fetchDiscoverableSupabaseAthletes,
  refreshSquadLiveStatuses,
  searchSupabaseAthletes,
} from '../services/supabaseSync';
import { AthleteAvatar } from './AthleteAvatar';
import {
  NeuDumbbellLoader,
  NeuProgressTrack,
  NeuSkeletonCards,
  StaggerCard,
} from './NeuMotion';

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
  const [loadingDiscover, setLoadingDiscover] = useState<boolean>(
    () => allUsers.filter((u) => !u.id.startsWith('demo-') && u.id !== activeUser.id).length === 0
  );
  const [cloudError, setCloudError] = useState<string | null>(null);

  const squadIdsRef = useRef<string[]>(activeUser.squadIds);
  const activeUserIdRef = useRef<string>(activeUser.id);
  const onSyncRemoteUsersRef = useRef(onSyncRemoteUsers);
  const onSupabaseErrorRef = useRef(onSupabaseError);

  squadIdsRef.current = activeUser.squadIds;
  activeUserIdRef.current = activeUser.id;
  onSyncRemoteUsersRef.current = onSyncRemoteUsers;
  onSupabaseErrorRef.current = onSupabaseError;

  const silentRefreshSquad = async (includeDirectory = false) => {
    const currentSquadIds = squadIdsRef.current;
    if (currentSquadIds.length > 0) {
      const { users } = await refreshSquadLiveStatuses(currentSquadIds);
      if (users.length > 0) {
        onSyncRemoteUsersRef.current?.(users);
      }
    }
    if (includeDirectory) {
      const { results } = await fetchDiscoverableSupabaseAthletes(activeUserIdRef.current);
      setDiscoverableCloudUsers(results);
      if (results.length > 0) {
        onSyncRemoteUsersRef.current?.(results);
      }
    }
  };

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

  useEffect(() => {
    let cancelled = false;
    const hasCachedUsers =
      allUsers.filter((u) => !u.id.startsWith('demo-') && u.id !== activeUser.id).length > 0;
    if (!hasCachedUsers) {
      setLoadingDiscover(true);
    }
    setCloudError(null);

    fetchDiscoverableSupabaseAthletes(activeUser.id)
      .then(({ results, error }) => {
        if (cancelled) return;
        if (error) {
          setCloudError(error);
          onSupabaseErrorRef.current?.(error);
        } else {
          onSupabaseErrorRef.current?.(null);
        }
        setDiscoverableCloudUsers(results);
        if (results.length > 0) {
          onSyncRemoteUsersRef.current?.(results);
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
          onSupabaseErrorRef.current?.(error);
        }
        if (users.length > 0) {
          onSyncRemoteUsersRef.current?.(users);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [activeUser.id, activeUser.squadIds.join(',')]);

  // Supabase Realtime channel ('squad-live') + visibilitychange silent re-fetch
  useEffect(() => {
    let refreshDebounceTimer: ReturnType<typeof setTimeout> | null = null;
    let directoryDebounceTimer: ReturnType<typeof setTimeout> | null = null;

    const scheduleSilentFriendRefresh = () => {
      if (refreshDebounceTimer) clearTimeout(refreshDebounceTimer);
      refreshDebounceTimer = setTimeout(() => {
        refreshDebounceTimer = null;
        void silentRefreshSquad(false);
      }, 150);
    };

    const scheduleSilentDirectoryRefresh = () => {
      if (directoryDebounceTimer) clearTimeout(directoryDebounceTimer);
      directoryDebounceTimer = setTimeout(() => {
        directoryDebounceTimer = null;
        void silentRefreshSquad(true);
      }, 250);
    };

    const handleRealtimeRow = (
      table: 'daily_logs' | 'profiles',
      payload: { new?: Record<string, unknown> | null }
    ) => {
      const row = payload.new;
      const changedUserId =
        typeof row?.user_id === 'string'
          ? row.user_id
          : typeof row?.id === 'string'
            ? row.id
            : null;

      if (!changedUserId) {
        scheduleSilentFriendRefresh();
        return;
      }

      if (squadIdsRef.current.includes(changedUserId)) {
        scheduleSilentFriendRefresh();
      } else if (table === 'profiles' && changedUserId !== activeUserIdRef.current) {
        scheduleSilentDirectoryRefresh();
      }
    };

    const channel = supabase
      .channel('squad-live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'daily_logs' },
        (payload) => handleRealtimeRow('daily_logs', payload)
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'daily_logs' },
        (payload) => handleRealtimeRow('daily_logs', payload)
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'profiles' },
        (payload) => handleRealtimeRow('profiles', payload)
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        (payload) => handleRealtimeRow('profiles', payload)
      )
      .subscribe();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void silentRefreshSquad(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (refreshDebounceTimer) clearTimeout(refreshDebounceTimer);
      if (directoryDebounceTimer) clearTimeout(directoryDebounceTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void supabase.removeChannel(channel);
    };
  }, [activeUser.id]);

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

  const cloudUsers = allUsers.filter((u) => !u.id.startsWith('demo-'));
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
          <h1 className="font-display text-xl font-bold text-[#F4F6FB]">Squad</h1>
          <span className="neu-section-label font-semibold">Squad Activity</span>
        </div>
        <section className="neu-card p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full neu-inset-sm flex items-center justify-center">
                <Users className="w-3.5 h-3.5 text-[#FFD15C]" />
              </div>
              <span className="neu-section-label font-semibold">Your Squad Circle</span>
            </div>
            <span className="text-xs font-stats text-[#7C829D] px-2.5 py-0.5 rounded-xl neu-inset-sm">
              {squadMembers.length} Friends · You
            </span>
          </div>
          <h2 className="font-display text-lg font-bold leading-[1.25] text-[#F4F6FB] text-balance">
            <span className="font-stats">{squadCompletedCount}</span> of <span className="font-stats">{totalCircleCount}</span> in Your Squad Crushed Today&apos;s Session
          </h2>
          <NeuProgressTrack
            percent={Math.round((squadCompletedCount / totalCircleCount) * 100)}
            heightClass="h-3"
          />
        </section>
      </StaggerCard>

      {/* Add Friends Search & Discovery */}
      <StaggerCard index={1}>
        <section className="neu-card p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#FF6B6B]" />
              <h2 className="neu-section-label font-semibold">Add Friends</h2>
            </div>
            <span className="text-[10px] text-[#7C829D]">Search by name or @username</span>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-[#7C829D] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-[#7C829D] hover:text-[#F4F6FB]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Search Results */}
          {cleanQuery && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-[#7C829D]">
                  Search Results ({searchResults.length})
                </p>
                {searchingCloud && <NeuDumbbellLoader compact title="Syncing..." />}
              </div>
              {searchResults.length === 0 ? (
                searchingCloud ? (
                  <NeuSkeletonCards count={1} />
                ) : (
                  <p className="text-xs text-[#7C829D] py-2">
                    No registered athlete matched &ldquo;{searchQuery}&rdquo;.
                  </p>
                )
              ) : (
                searchResults.map((candidate) => {
                  const isAdded = activeUser.squadIds.includes(candidate.id);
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
                            <p className="text-xs font-bold text-[#F4F6FB] truncate">{candidate.name}</p>
                            <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap neu-raised-sm text-[#FFD15C]">
                              {candidate.gender === 'female' ? 'Female' : 'Male'}
                            </span>
                            {isAdded && (
                              <span
                                className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap neu-raised-sm"
                                style={{
                                  color: candidate.dailyLog.workoutCompleted
                                    ? NEU_PALETTE.yellow
                                    : '#7C829D',
                                }}
                              >
                                {candidate.dailyLog.workoutCompleted ? 'Crushed It' : 'In Progress'}
                              </span>
                            )}
                          </div>
                          {isAdded ? (
                            <>
                              <p className="text-[10px] text-[#7C829D] truncate mt-0.5">
                                <span className="text-[#FF6B6B]">
                                  {getShortGoalLabel(candidate.goal)}
                                </span>{' '}
                                · {getTodaySplitBadge(candidate)}
                              </p>
                              <p className="text-[10px] text-[#7C829D] truncate font-stats">
                                {candidate.dailyLog.waterMl}ml · {candidate.dailyLog.steps.toLocaleString()} steps ·{' '}
                                {candidate.dailyLog.sleepHours.toFixed(1)}h sleep
                              </p>
                            </>
                          ) : (
                            <p className="text-[10px] text-[#7C829D] truncate mt-0.5">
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
                          isAdded ? 'neu-btn text-[#7C829D]' : 'neu-btn-primary text-[#F4F6FB]'
                        }`}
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
            <div className="px-3 py-2 rounded-xl neu-inset-sm border border-[#FF3E8D]/35 text-[11px] text-[#FF6B6B] flex items-center justify-between gap-2">
              <span className="truncate">Cloud query issue: {cloudError}</span>
              <button
                type="button"
                onClick={loadLiveDirectory}
                className="text-[10px] font-semibold underline shrink-0 text-[#F4F6FB]"
              >
                Retry
              </button>
            </div>
          )}

          {/* Registered Athletes Available to Add */}
          {!cleanQuery && loadingDiscover && discoverSuggestions.length === 0 && (
            <div className="pt-1 space-y-2.5">
              <NeuDumbbellLoader compact title="Loading registered athletes..." />
              <NeuSkeletonCards count={2} />
            </div>
          )}

          {!cleanQuery && discoverSuggestions.length > 0 && (
            <div className="pt-1 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold text-[#7C829D]">
                  Registered Athletes ({discoverSuggestions.length})
                </p>
                <button
                  type="button"
                  onClick={loadLiveDirectory}
                  className="text-[10px] font-semibold text-[#7C829D] hover:text-[#F4F6FB] transition-colors"
                >
                  Refresh Live
                </button>
              </div>
              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-0.5">
                {discoverSuggestions.map((candidate) => (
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
                          <p className="text-xs font-bold text-[#F4F6FB] truncate">{candidate.name}</p>
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap neu-raised-sm text-[#FFD15C]">
                            {candidate.gender === 'female' ? 'Female' : 'Male'}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#7C829D] truncate mt-0.5">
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
                      className="min-h-[36px] px-3 rounded-xl text-[11px] font-semibold text-[#F4F6FB] flex items-center gap-1 shrink-0 neu-btn-primary"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Add Friend</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </StaggerCard>

      {/* Personal Squad Friends List (Sculpted List Cards) */}
      {rankedSquad.length === 0 ? (
        <StaggerCard index={2}>
          <section className="neu-card p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#F4F6FB]">Your Squad List is Empty</p>
            <p className="text-xs text-[#7C829D] leading-relaxed">
              Search athletes above by name or @username to add training partners to your personal
              Squad.
            </p>
          </section>
        </StaggerCard>
      ) : (
        <div className="space-y-3">
          {rankedSquad.map((athlete, idx) => {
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
                  className="w-full text-left neu-card p-4 space-y-3 transition-transform cursor-pointer active:scale-[0.99]"
                >
                  {/* Row 1: Raised Avatar Ring + Badge, Uppercase Tracked Label + Name, Right Stats */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <AthleteAvatar
                        name={athlete.name}
                        avatarUrl={athlete.avatarUrl}
                        gender={athlete.gender}
                        sizeClass="w-11 h-11"
                        badge={
                          <span className="inline-flex items-center gap-0.5 font-stats">
                            <Flame className="w-2.5 h-2.5" />
                            {athlete.streakDays}
                          </span>
                        }
                      />
                      <div className="min-w-0">
                        <span className="neu-section-label font-semibold block truncate">
                          {getShortGoalLabel(athlete.goal)}
                        </span>
                        <h2 className="text-sm font-bold text-[#F4F6FB] truncate mt-0.5">
                          {athlete.name}
                        </h2>
                        <span className="text-[10px] text-[#7C829D] truncate block">
                          {athlete.username}
                        </span>
                      </div>
                    </div>

                    {/* Right-aligned Completion Status Badge */}
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                        athlete.dailyLog.workoutCompleted
                          ? 'text-[#F4F6FB] neu-btn-primary'
                          : 'neu-inset-sm text-[#7C829D]'
                      }`}
                    >
                      {athlete.dailyLog.workoutCompleted ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Crushed It</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3 text-[#FFD15C]" />
                          <span>In Progress</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Row 2: Current Training Split Day Badge + Live Sets */}
                  {(() => {
                    const todaySplit = athlete.split[todayIdx] ?? athlete.split[0];
                    const totalFriendSets =
                      todaySplit && !todaySplit.isRestDay
                        ? todaySplit.exercises.reduce((s, ex) => s + ex.sets.length, 0)
                        : 0;
                    const doneFriendSets =
                      todaySplit && !todaySplit.isRestDay
                        ? todaySplit.exercises.reduce(
                            (s, ex) => s + ex.sets.filter((st) => st.completed).length,
                            0
                          )
                        : 0;
                    return (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl neu-inset-sm">
                        <div className="flex items-center gap-2 min-w-0">
                          <Dumbbell className="w-3.5 h-3.5 shrink-0 text-[#FF6B6B]" />
                          <span className="text-[11px] font-medium text-[#F4F6FB] truncate">
                            {getTodaySplitBadge(athlete)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {totalFriendSets > 0 && (
                            <span className="text-[10px] font-stats font-bold text-[#FFD15C]">
                              {doneFriendSets}/{totalFriendSets} sets
                            </span>
                          )}
                          <ChevronRight className="w-3.5 h-3.5 text-[#7C829D]" />
                        </div>
                      </div>
                    );
                  })()}

                  {/* Row 3: Mini Progress Bars for Water, Steps, Sleep */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-[#7C829D]">Water</span>
                        <span className="font-stats font-semibold text-[#F4F6FB]">{waterPct}%</span>
                      </div>
                      <NeuProgressTrack percent={waterPct} heightClass="h-2" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-[#7C829D]">Steps</span>
                        <span className="font-stats font-semibold text-[#F4F6FB]">{stepsPct}%</span>
                      </div>
                      <NeuProgressTrack percent={stepsPct} heightClass="h-2" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-[#7C829D]">Sleep</span>
                        <span className="font-stats font-semibold text-[#F4F6FB]">{sleepPct}%</span>
                      </div>
                      <NeuProgressTrack percent={sleepPct} heightClass="h-2" />
                    </div>
                  </div>

                  {/* Row 4: Hype & Tap Hint */}
                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
                    <span className="text-[11px] text-[#7C829D] font-stats">
                      {athlete.hypeReceived} hype · Tap card for full profile
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSendHype(athlete.id);
                      }}
                      className="min-h-[38px] px-3.5 rounded-xl neu-btn text-xs font-semibold text-[#F4F6FB] flex items-center gap-1.5"
                    >
                      <Zap className="w-3.5 h-3.5 text-[#FFD15C]" />
                      <span>Send Hype</span>
                    </button>
                  </div>
                </div>
              </StaggerCard>
            );
          })}
        </div>
      )}

      {/* Full Friend Athlete Profile & Progress Modal */}
      <AnimatePresence>
        {inspectedFriend && (() => {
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
              className="fixed inset-0 z-[10000] bg-[#0B0C11]/82 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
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
                className="w-full max-w-[406px] neu-card overflow-hidden flex flex-col max-h-[86vh]"
              >
                {/* Modal Header */}
                <div className="px-5 py-4 border-b border-white/[0.04] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <AthleteAvatar
                      name={inspectedFriend.name}
                      avatarUrl={inspectedFriend.avatarUrl}
                      gender={inspectedFriend.gender}
                      sizeClass="w-12 h-12"
                    />
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-[#F4F6FB] truncate">
                        {inspectedFriend.name}
                      </h2>
                      <p className="text-xs text-[#7C829D] truncate">
                        {inspectedFriend.username} ·{' '}
                        <span className="text-[#FFD15C]">
                          {inspectedFriend.goal}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFriendId(null)}
                    aria-label="Close athlete profile"
                    className="min-w-[40px] min-h-[40px] rounded-xl neu-btn flex items-center justify-center text-[#7C829D] hover:text-[#F4F6FB]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Scrollable Body */}
                <div className="p-5 overflow-y-auto space-y-5">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-2xl neu-inset-sm">
                      <p className="text-[10px] text-[#7C829D]">Consistency</p>
                      <p className="text-lg font-bold font-stats neu-text-gradient mt-0.5">
                        {consistencyRate}%
                      </p>
                      <p className="text-[10px] text-[#7C829D]">
                        {completedTraining}/{plannedTraining.length} sessions
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl neu-inset-sm">
                      <p className="text-[10px] text-[#7C829D]">Current Streak</p>
                      <p className="text-lg font-bold font-stats text-[#F4F6FB] mt-0.5">
                        {inspectedFriend.streakDays}d
                      </p>
                      <p className="text-[10px] text-[#7C829D]">Active run</p>
                    </div>

                    <div className="p-3 rounded-2xl neu-inset-sm">
                      <p className="text-[10px] text-[#7C829D]">Weight Shift</p>
                      <p className="text-lg font-bold font-stats text-[#F4F6FB] mt-0.5">
                        {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
                      </p>
                      <p className="text-[10px] text-[#7C829D]">
                        Now {inspectedFriend.metrics.weightKg} kg
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl neu-inset-sm space-y-1.5">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#FF6B6B]" />
                      <h3 className="text-xs font-bold text-[#F4F6FB]">Physique &amp; Goal Progress</h3>
                    </div>
                    <p className="text-xs text-[#7C829D] leading-relaxed">
                      Training on <span className="text-[#F4F6FB] font-semibold">{inspectedFriend.goal}</span> at{' '}
                      <span className="font-stats text-[#F4F6FB]">
                        {inspectedFriend.metrics.weightKg} kg
                      </span>{' '}
                      ({inspectedFriend.metrics.heightCm} cm).{' '}
                      {weightDelta !== 0
                        ? `Logged ${weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg net shift across the last month.`
                        : 'Maintaining baseline body composition.'}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-[#FFD15C]" />
                      <h3 className="text-xs font-bold text-[#F4F6FB]">Current 7-Day Training Split</h3>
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
                                    borderColor: 'rgba(255, 209, 92, 0.35)',
                                  }
                                : undefined
                            }
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-[#F4F6FB] mr-2">{day.dayLabel}</span>
                              <span className="text-[#7C829D] truncate">
                                {day.title.replace(/^Day\s+\d+:\s*/i, '')}
                              </span>
                            </div>
                            {isToday && (
                              <span className="text-[10px] font-bold whitespace-nowrap text-[#FFD15C]">
                                Today
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <Dumbbell className="w-4 h-4 text-[#FF6B6B]" />
                      <h3 className="text-xs font-bold text-[#F4F6FB]">Recent Completed Workouts</h3>
                    </div>
                    {inspectedFriend.recentWorkouts.length === 0 ? (
                      <p className="text-xs text-[#7C829D]">No recent workouts logged yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {inspectedFriend.recentWorkouts.map((rw) => (
                          <div
                            key={rw.id}
                            className="p-3 rounded-2xl neu-inset-sm flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#F4F6FB] truncate">{rw.title}</p>
                              <p className="text-[11px] text-[#7C829D]">
                                {rw.dateLabel} · {rw.durationMin} min · {rw.setsCompleted} sets
                              </p>
                            </div>
                            <Check className="w-4 h-4 shrink-0 text-[#FFD15C]" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Modal Footer Actions */}
                <div className="px-5 py-4 border-t border-white/[0.04] flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onSendHype(inspectedFriend.id);
                    }}
                    className="flex-1 min-h-[46px] rounded-2xl text-xs font-semibold text-[#F4F6FB] flex items-center justify-center gap-1.5 neu-btn-primary"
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
                    className="min-h-[46px] px-4 rounded-2xl neu-btn text-xs font-semibold text-[#7C829D] hover:text-[#F4F6FB] flex items-center justify-center gap-1.5"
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
