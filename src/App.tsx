import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, X } from 'lucide-react';
import type {
  PhysiqueGoal,
  ReminderSettings,
  TabKey,
  ToastMessage,
  UserProfile,
} from './types/kinetix';
import { supabase } from './lib/supabase';
import { db, getTodaySplitDayIndex } from './services/db';
import {
  evaluateRolloverLifecycle,
  formatLocalDateKey,
  getSplitDayIndexForDateKey,
  hasStreakPopupShownToday,
  markMissedPromptShownToday,
  markStreakPopupShownToday,
  saveDaySnapshot,
  type DailyLogSummary,
  type DaySnapshot,
} from './services/dateStreakEngine';
import {
  checkSupabaseConnection,
  fetchLogsByDateMapForUser,
  flushDebouncedDailyLogSync,
  hydrateAuthenticatedUserFromSupabase,
  restoreSupabaseSession,
  scheduleDebouncedDailyLogSync,
  signInWithSupabase,
  signOutFromSupabase,
  signUpWithSupabase,
  syncDailyLogToSupabase,
  syncProfileToSupabase,
  syncUserPlanToSupabase,
  upsertDailyLogFromSnapshot,
  type SupabaseConnectionStatus,
  type SupabaseWriteResult,
} from './services/supabaseSync';
import {
  applyThemeCssVars,
  calculateSleepTargetHours,
  resolveTheme,
} from './services/theme';
import { AuthScreen } from './components/AuthScreen';
import { OnboardingWizard } from './components/OnboardingWizard';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { DashboardTab } from './components/DashboardTab';
import { WorkoutTab } from './components/WorkoutTab';
import { ProgressTab } from './components/ProgressTab';
import { SquadTab } from './components/SquadTab';
import { ProfileTab } from './components/ProfileTab';
import {
  FloatingRestTimer,
  playTimerChime,
  type GlobalRestTimerState,
} from './components/FloatingRestTimer';
import { MissedDayModal, StreakMilestoneModal } from './components/StreakModals';
import { ToastOverlay } from './components/ToastOverlay';
import {
  NeuDumbbellLoader,
  NeuSkeletonCards,
  SplashScreen,
} from './components/NeuMotion';

const SPLASH_SHOWN_KEY = 'gymfreak_splash_shown';
const ACTIVE_TAB_KEY = 'gymfreak_active_tab';
const SELECTED_DAY_KEY = 'gymfreak_selected_day';
const SCROLL_PREFIX = 'gymfreak_scroll_';
const VALID_TABS: TabKey[] = ['home', 'workout', 'progress', 'squad', 'profile'];

function readSavedActiveTab(): TabKey {
  try {
    const saved = sessionStorage.getItem(ACTIVE_TAB_KEY) as TabKey | null;
    return saved && VALID_TABS.includes(saved) ? saved : 'home';
  } catch {
    return 'home';
  }
}

function readSavedWorkoutDay(): number | null {
  try {
    const raw = sessionStorage.getItem(SELECTED_DAY_KEY);
    if (raw === null) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed >= 0 && parsed <= 6 ? parsed : null;
  } catch {
    return null;
  }
}

function getTabScrollPosition(tab: TabKey): number {
  try {
    const raw = sessionStorage.getItem(`${SCROLL_PREFIX}${tab}`);
    const val = Number(raw ?? '0');
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function saveTabScrollPosition(tab: TabKey, scrollY?: number): void {
  try {
    const y = Math.max(0, Math.round(scrollY ?? window.scrollY));
    sessionStorage.setItem(`${SCROLL_PREFIX}${tab}`, String(y));
  } catch {
    // Ignore storage restrictions
  }
}

function clearNavigationSessionStorage(): void {
  try {
    sessionStorage.removeItem(ACTIVE_TAB_KEY);
    sessionStorage.removeItem(SELECTED_DAY_KEY);
    for (const tab of VALID_TABS) {
      sessionStorage.removeItem(`${SCROLL_PREFIX}${tab}`);
    }
  } catch {
    // Ignore storage restrictions
  }
}

function hasSupabaseAuthTokenInStorage(): boolean {
  try {
    return Object.keys(localStorage).some(
      (k) =>
        k.startsWith('sb-') &&
        k.endsWith('-auth-token') &&
        Boolean(localStorage.getItem(k))
    );
  } catch {
    return false;
  }
}

export default function App() {
  const [initialCachedUser] = useState<UserProfile | null>(() => db.getActiveUser());
  const [users, setUsers] = useState<UserProfile[]>(() => db.getUsers());
  const [activeUser, setActiveUser] = useState<UserProfile | null>(() => initialCachedUser);
  const [viewMode, setViewMode] = useState<'auth' | 'onboarding' | 'app'>(() =>
    initialCachedUser ? 'app' : 'auth'
  );
  const [onboardingPrefill, setOnboardingPrefill] = useState<{
    email?: string;
    password?: string;
  }>({});
  const [activeTab, setActiveTabState] = useState<TabKey>(() => readSavedActiveTab());
  const [todayDateKey, setTodayDateKey] = useState<string>(() => formatLocalDateKey());
  const todayDayIndex = getSplitDayIndexForDateKey(todayDateKey);
  const [selectedWorkoutDay, setSelectedWorkoutDayState] = useState<number>(
    () => readSavedWorkoutDay() ?? getTodaySplitDayIndex()
  );
  const [missedDayModal, setMissedDayModal] = useState<{
    open: boolean;
    todayDayName: string;
    missedDayName: string;
  } | null>(null);
  const [streakMilestoneModal, setStreakMilestoneModal] = useState<{
    open: boolean;
    streakDays: number;
  } | null>(null);
  const [restTimer, setRestTimer] = useState<GlobalRestTimerState>({
    active: false,
    running: false,
    exerciseName: 'Rest Period',
    totalSeconds: 90,
    secondsLeft: 90,
    endTimeMs: null,
    completed: false,
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SHOWN_KEY) !== 'true';
    } catch {
      return true;
    }
  });
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(
    () => !initialCachedUser && hasSupabaseAuthTokenInStorage()
  );
  const [supabaseErrorBanner, setSupabaseErrorBanner] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<SupabaseConnectionStatus>({
    connected: true,
    label: 'Cloud Synced',
    detail: 'Supabase client active (https://jjiiqxflepnsaybotsdx.supabase.co).',
  });

  useEffect(() => {
    if (!showSplash) return;
    try {
      sessionStorage.setItem(SPLASH_SHOWN_KEY, 'true');
    } catch {
      // Ignore storage restrictions
    }
    const t = setTimeout(() => setShowSplash(false), 1400);
    return () => clearTimeout(t);
  }, [showSplash]);

  const manualAuthInFlightRef = useRef(false);
  const activeUserRef = useRef<UserProfile | null>(null);
  const activeTabRef = useRef<TabKey>(activeTab);
  const todayDateKeyRef = useRef<string>(todayDateKey);
  const rolloverInFlightRef = useRef(false);
  const isRestoringScrollRef = useRef(false);
  const lastCloudHydrationAtRef = useRef<number>(0);

  activeUserRef.current = activeUser;
  activeTabRef.current = activeTab;
  todayDateKeyRef.current = todayDateKey;

  const setActiveTab = (nextTab: TabKey) => {
    if (nextTab !== activeTabRef.current) {
      saveTabScrollPosition(activeTabRef.current, window.scrollY);
    }
    try {
      sessionStorage.setItem(ACTIVE_TAB_KEY, nextTab);
    } catch {
      // Ignore storage restrictions
    }
    activeTabRef.current = nextTab;
    setActiveTabState(nextTab);
  };

  const setSelectedWorkoutDay = (dayIndex: number) => {
    try {
      sessionStorage.setItem(SELECTED_DAY_KEY, String(dayIndex));
    } catch {
      // Ignore storage restrictions
    }
    setSelectedWorkoutDayState(dayIndex);
  };

  const restoreScrollForTab = (tab: TabKey) => {
    const savedY = getTabScrollPosition(tab);
    isRestoringScrollRef.current = true;
    requestAnimationFrame(() => {
      window.scrollTo(0, savedY);
      requestAnimationFrame(() => {
        if (Math.abs(window.scrollY - savedY) > 2) {
          window.scrollTo(0, savedY);
        }
        isRestoringScrollRef.current = false;
      });
    });
  };

  // Never compute gender theme while auth is loading; wait for profile row
  const theme = resolveTheme(
    !isAuthLoading && viewMode === 'app' && activeUser ? activeUser.gender : null
  );

  useEffect(() => {
    applyThemeCssVars(theme);
  }, [theme]);

  // Global timestamp-based Rest Timer ticker (persists across all tabs)
  useEffect(() => {
    if (!restTimer.active || !restTimer.running || !restTimer.endTimeMs) return;

    const tick = () => {
      setRestTimer((prev) => {
        if (!prev.active || !prev.running || !prev.endTimeMs) return prev;
        const remaining = Math.max(0, Math.ceil((prev.endTimeMs - Date.now()) / 1000));
        if (remaining <= 0) {
          playTimerChime();
          if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            try {
              navigator.vibrate([200, 100, 200]);
            } catch {
              // Ignore vibration restrictions
            }
          }
          return {
            ...prev,
            running: false,
            secondsLeft: 0,
            endTimeMs: null,
            completed: true,
          };
        }
        if (remaining === prev.secondsLeft) return prev;
        return {
          ...prev,
          secondsLeft: remaining,
        };
      });
    };

    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [restTimer.active, restTimer.running, restTimer.endTimeMs]);

  const startRestTimer = (durationSeconds: number, exerciseName = 'Active Rest') => {
    const safeDuration = Math.max(15, Math.round(durationSeconds));
    setRestTimer({
      active: true,
      running: true,
      exerciseName,
      totalSeconds: safeDuration,
      secondsLeft: safeDuration,
      endTimeMs: Date.now() + safeDuration * 1000,
      completed: false,
    });
  };

  const toggleRestTimer = () => {
    setRestTimer((prev) => {
      if (!prev.active) {
        const dur = prev.totalSeconds || 90;
        return {
          ...prev,
          active: true,
          running: true,
          secondsLeft: dur,
          endTimeMs: Date.now() + dur * 1000,
          completed: false,
        };
      }
      if (prev.completed || prev.secondsLeft <= 0) {
        const dur = prev.totalSeconds || 90;
        return {
          ...prev,
          running: true,
          secondsLeft: dur,
          endTimeMs: Date.now() + dur * 1000,
          completed: false,
        };
      }
      if (prev.running) {
        const remaining = prev.endTimeMs
          ? Math.max(0, Math.ceil((prev.endTimeMs - Date.now()) / 1000))
          : prev.secondsLeft;
        return {
          ...prev,
          running: false,
          secondsLeft: remaining,
          endTimeMs: null,
        };
      }
      const resumeSeconds = Math.max(1, prev.secondsLeft);
      return {
        ...prev,
        running: true,
        endTimeMs: Date.now() + resumeSeconds * 1000,
        completed: false,
      };
    });
  };

  const adjustRestTimer = (deltaSeconds: number) => {
    setRestTimer((prev) => {
      if (!prev.active) return prev;
      if (prev.running && prev.endTimeMs) {
        const currentRemaining = Math.max(0, Math.ceil((prev.endTimeMs - Date.now()) / 1000));
        const nextRemaining = Math.max(5, currentRemaining + deltaSeconds);
        return {
          ...prev,
          totalSeconds: Math.max(prev.totalSeconds, nextRemaining),
          secondsLeft: nextRemaining,
          endTimeMs: Date.now() + nextRemaining * 1000,
          completed: false,
        };
      }
      const nextRemaining = Math.max(5, prev.secondsLeft + deltaSeconds);
      return {
        ...prev,
        totalSeconds: Math.max(prev.totalSeconds, nextRemaining),
        secondsLeft: nextRemaining,
        completed: false,
      };
    });
  };

  const resetRestTimer = (durationSeconds?: number) => {
    setRestTimer((prev) => {
      const target = Math.max(15, Math.round(durationSeconds ?? prev.totalSeconds ?? 90));
      return {
        ...prev,
        active: true,
        running: false,
        totalSeconds: target,
        secondsLeft: target,
        endTimeMs: null,
        completed: false,
      };
    });
  };

  const dismissRestTimer = () => {
    setRestTimer((prev) => ({
      ...prev,
      active: false,
      running: false,
      endTimeMs: null,
      completed: false,
    }));
  };

  const runRolloverAndStreakCheck = async (
    cloudUser: UserProfile,
    logsByDate?: Map<string, DailyLogSummary>,
    inMemoryPrevSnapshot?: DaySnapshot | null
  ): Promise<UserProfile> => {
    const evalRes = evaluateRolloverLifecycle(cloudUser, {
      logsByDate,
      inMemoryPreviousSnapshot: inMemoryPrevSnapshot,
    });

    if (evalRes.todayDateKey !== todayDateKeyRef.current) {
      setTodayDateKey(evalRes.todayDateKey);
      todayDateKeyRef.current = evalRes.todayDateKey;
    }

    const savedDay = readSavedWorkoutDay();
    if (evalRes.didDayRollover || savedDay === null) {
      setSelectedWorkoutDay(evalRes.todayDayIndex);
    }

    const finalUser = db.upsertSyncedUser(evalRes.updatedUser, true);
    const prevUser = activeUserRef.current;
    const userChanged =
      !prevUser || JSON.stringify(prevUser) !== JSON.stringify(finalUser);
    if (userChanged) {
      setUsers(db.getUsers());
      setActiveUser(finalUser);
    }

    if (evalRes.archivedPreviousDay) {
      void upsertDailyLogFromSnapshot(finalUser.id, evalRes.archivedPreviousDay);
    }
    if (evalRes.didWeeklyReset) {
      void Promise.all([
        syncUserPlanToSupabase(finalUser),
        syncDailyLogToSupabase(finalUser, evalRes.todayDayIndex),
      ]);
    } else if (evalRes.didDayRollover) {
      void syncDailyLogToSupabase(finalUser, evalRes.todayDayIndex);
    }
    if (evalRes.didStreakReset) {
      void syncProfileToSupabase(finalUser);
    }

    if (evalRes.shouldShowMissedModal && evalRes.missedDayInfo) {
      markMissedPromptShownToday(finalUser.id, evalRes.todayDateKey);
      setMissedDayModal({
        open: true,
        todayDayName: evalRes.missedDayInfo.todayDayName,
        missedDayName: evalRes.missedDayInfo.missedDayName,
      });
    } else if (evalRes.shouldShowStreakModal) {
      markStreakPopupShownToday(finalUser.id, evalRes.todayDateKey);
      setStreakMilestoneModal({
        open: true,
        streakDays: finalUser.streakDays,
      });
    }

    return finalUser;
  };

  // Boot session restoration & real-time Supabase onAuthStateChange listener (background sync, never blocks UI)
  useEffect(() => {
    let cancelled = false;

    const applyHydratedUser = async (
      cloudUser: UserProfile,
      logsByDate?: Map<string, DailyLogSummary>
    ) => {
      lastCloudHydrationAtRef.current = Date.now();
      await runRolloverAndStreakCheck(cloudUser, logsByDate);
      if (cancelled) return;
      setViewMode((prev) => (prev === 'onboarding' ? prev : 'app'));
    };

    const verifyCloud = async () => {
      const status = await checkSupabaseConnection();
      if (cancelled) return;
      setConnectionStatus(status);
      if (status.diagnosticError) {
        setSupabaseErrorBanner(status.diagnosticError);
      }
    };
    void verifyCloud();

    restoreSupabaseSession()
      .then(async (res) => {
        if (cancelled) return;
        if (res.error) {
          setSupabaseErrorBanner(res.error);
        }
        if (res.user) {
          await applyHydratedUser(res.user, res.logsByDate);
        } else if (!res.error) {
          db.signOut();
          setActiveUser(null);
          setViewMode('auth');
        }
      })
      .finally(() => {
        if (!cancelled) setIsAuthLoading(false);
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;

      if (event === 'SIGNED_OUT') {
        db.signOut();
        clearNavigationSessionStorage();
        setActiveUser(null);
        setMissedDayModal(null);
        setStreakMilestoneModal(null);
        setViewMode('auth');
        setIsAuthLoading(false);
        return;
      }

      if (
        (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') &&
        session?.user &&
        !manualAuthInFlightRef.current
      ) {
        const alreadyLoadedSameUser = activeUserRef.current?.id === session.user.id;
        const syncedRecently = Date.now() - lastCloudHydrationAtRef.current < 15000;
        if (event === 'TOKEN_REFRESHED' && alreadyLoadedSameUser && syncedRecently) {
          return;
        }
        if (!alreadyLoadedSameUser) {
          // Only show loader if we truly don't have a cached active user yet
          if (!activeUserRef.current) {
            setIsAuthLoading(true);
          }
        }
        hydrateAuthenticatedUserFromSupabase(session.user)
          .then(async (res) => {
            if (cancelled) return;
            if (res.error) {
              setSupabaseErrorBanner(res.error);
            }
            if (res.user) {
              await applyHydratedUser(res.user, res.logsByDate);
            }
          })
          .finally(() => {
            if (!cancelled) setIsAuthLoading(false);
          });
      }
    });

    return () => {
      cancelled = true;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Scroll restoration on mount & tab switches
  useEffect(() => {
    try {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
    } catch {
      // Ignore history API restrictions
    }
  }, []);

  useEffect(() => {
    if (viewMode !== 'app' || isAuthLoading) return;
    restoreScrollForTab(activeTab);
  }, [activeTab, viewMode, isAuthLoading]);

  // Throttled scroll tracking + midnight rollover watcher + visibility auto-flush/restore
  useEffect(() => {
    if (viewMode !== 'app' || !activeUser?.id) return;

    const checkDateChange = async () => {
      if (rolloverInFlightRef.current) return;
      const currentUser = activeUserRef.current;
      if (!currentUser) return;

      const latestDateKey = formatLocalDateKey();
      if (latestDateKey === todayDateKeyRef.current) return;

      rolloverInFlightRef.current = true;
      try {
        await flushDebouncedDailyLogSync();
        const prevSnapshot: DaySnapshot | null =
          currentUser.dailyLog?.dateKey && currentUser.dailyLog.dateKey !== latestDateKey
            ? {
                dateKey: currentUser.dailyLog.dateKey,
                dayIndex: getSplitDayIndexForDateKey(currentUser.dailyLog.dateKey),
                dailyLog: { ...currentUser.dailyLog },
                split: currentUser.split,
                weightKg: currentUser.metrics.weightKg,
                goal: currentUser.goal,
              }
            : null;

        const logsByDate = await fetchLogsByDateMapForUser(currentUser.id);
        await runRolloverAndStreakCheck(currentUser, logsByDate, prevSnapshot);
      } finally {
        rolloverInFlightRef.current = false;
      }
    };

    let scrollThrottleTimer: ReturnType<typeof setTimeout> | null = null;
    const handleScroll = () => {
      if (isRestoringScrollRef.current) return;
      if (scrollThrottleTimer) return;
      scrollThrottleTimer = setTimeout(() => {
        scrollThrottleTimer = null;
        if (!isRestoringScrollRef.current) {
          saveTabScrollPosition(activeTabRef.current, window.scrollY);
        }
      }, 100);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveTabScrollPosition(activeTabRef.current, window.scrollY);
        if (activeUserRef.current) {
          db.saveUserCache(activeUserRef.current);
        }
        void flushDebouncedDailyLogSync();
      } else if (document.visibilityState === 'visible') {
        restoreScrollForTab(activeTabRef.current);
        void checkDateChange();
      }
    };

    const handleFocus = () => {
      void checkDateChange();
    };

    const handlePageHide = () => {
      saveTabScrollPosition(activeTabRef.current, window.scrollY);
      if (activeUserRef.current) {
        db.saveUserCache(activeUserRef.current);
      }
      void flushDebouncedDailyLogSync();
    };

    const interval = setInterval(() => {
      void checkDateChange();
    }, 30000);

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      if (scrollThrottleTimer) clearTimeout(scrollThrottleTimer);
      clearInterval(interval);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, [viewMode, activeUser?.id]);

  useEffect(() => {
    const cleanInjected = () => {
      document
        .querySelectorAll(
          'iframe[src*="netlify" i], [class*="netlify" i], [id*="netlify" i], [data-netlify], a[href*="netlify.com"]'
        )
        .forEach((el) => {
          if (el.id !== 'root') el.remove();
        });
      document.querySelectorAll('div, aside, footer, section, a, span').forEach((el) => {
        if (el.id === 'root' || (el.closest('#root') && el.children.length > 3)) return;
        const txt = (el.textContent ?? '').trim();
        if (/powered\s+by\s+netlify/i.test(txt) && txt.length < 120) {
          const target = el.closest('[style*="fixed"], [style*="sticky"], footer, aside') ?? el;
          if (target.id !== 'root') target.remove();
        }
      });
    };

    cleanInjected();
    const observer = new MutationObserver(() => cleanInjected());
    observer.observe(document.documentElement, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev.slice(0, 2)]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const syncUsers = (updatedActive: UserProfile | null) => {
    setUsers(db.getUsers());
    setActiveUser(updatedActive);
  };

  const trackWriteResult = (res: SupabaseWriteResult, contextLabel: string) => {
    if (res.ok) {
      setSupabaseErrorBanner(null);
      setConnectionStatus({
        connected: true,
        label: 'Cloud Synced',
        detail: `Last synced ${contextLabel} at ${new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}.`,
      });
    } else if (res.error) {
      setSupabaseErrorBanner(res.error);
      setConnectionStatus({
        connected: true,
        label: 'Cloud Synced',
        detail: res.error,
        diagnosticError: res.error,
      });
      pushToast({
        title: 'Supabase Sync Error',
        body: res.error,
        category: 'alert',
      });
    }
  };

  const handleEmailSignIn = async (
    email: string,
    password: string
  ): Promise<string | undefined> => {
    manualAuthInFlightRef.current = true;
    setIsAuthLoading(true);
    setSupabaseErrorBanner(null);
    try {
      const res = await signInWithSupabase(email, password);
      if (res.error && !res.user) {
        setSupabaseErrorBanner(res.error);
        return res.error;
      }
      if (!res.user) {
        return 'Supabase Error: Unable to sign in.';
      }
      if (res.error) {
        setSupabaseErrorBanner(res.error);
      }
      await runRolloverAndStreakCheck(res.user, res.logsByDate);
      clearNavigationSessionStorage();
      setSelectedWorkoutDay(getTodaySplitDayIndex());
      setActiveTab('home');
      setViewMode('app');
      void checkSupabaseConnection().then((status) => {
        setConnectionStatus(status);
        if (status.diagnosticError) setSupabaseErrorBanner(status.diagnosticError);
      });
      return undefined;
    } finally {
      manualAuthInFlightRef.current = false;
      setIsAuthLoading(false);
    }
  };

  const handleStartOnboarding = (prefill?: { email?: string; password?: string }) => {
    setOnboardingPrefill(prefill ?? {});
    setViewMode('onboarding');
  };

  const handleOnboardingComplete = async (data: {
    name: string;
    email: string;
    password: string;
    gender: UserProfile['gender'];
    goal: PhysiqueGoal;
    metrics: UserProfile['metrics'];
    schedule: UserProfile['schedule'];
    split: UserProfile['split'];
    quotes: string[];
    blueprintSource: 'gemini-2.5-flash' | 'kinetix-engine';
  }): Promise<string | undefined> => {
    manualAuthInFlightRef.current = true;
    setSupabaseErrorBanner(null);
    try {
      const res = await signUpWithSupabase(data);
      if (res.error && !res.user) {
        setSupabaseErrorBanner(res.error);
        return res.error;
      }
      if (!res.user) {
        return 'Supabase Error: Unable to create athlete account.';
      }
      if (res.error) {
        setSupabaseErrorBanner(res.error);
      }
      const created = await runRolloverAndStreakCheck(res.user, new Map());
      clearNavigationSessionStorage();
      setSelectedWorkoutDay(getTodaySplitDayIndex());
      setActiveTab('home');
      setViewMode('app');
      void checkSupabaseConnection().then((status) => {
        setConnectionStatus(status);
        if (status.diagnosticError) setSupabaseErrorBanner(status.diagnosticError);
      });
      pushToast({
        title: 'Custom Blueprint Ready',
        body: res.notice
          ? `${created.name.split(/\s+/)[0]}, ${res.notice}`
          : `${created.name.split(/\s+/)[0]}, your 7-day ${created.goal} routine is active.`,
        category: 'success',
      });
      return undefined;
    } finally {
      manualAuthInFlightRef.current = false;
    }
  };

  const handleSignOut = () => {
    void flushDebouncedDailyLogSync().finally(() => {
      void signOutFromSupabase();
    });
    clearNavigationSessionStorage();
    dismissRestTimer();
    setMissedDayModal(null);
    setStreakMilestoneModal(null);
    setActiveUser(null);
    setViewMode('auth');
  };

  const handleToggleSquadMember = async (friendId: string) => {
    if (!activeUser) return;
    const res = db.toggleSquadMember(activeUser.id, friendId);
    syncUsers(res.user);
    pushToast({
      title: res.added ? 'Friend Added' : 'Removed from Squad',
      body: res.added
        ? `${res.friendName} is now in your Squad circle.`
        : `${res.friendName} was removed from your Squad list.`,
      category: 'info',
    });
    if (res.user) {
      const writeRes = await syncProfileToSupabase(res.user);
      trackWriteResult(writeRes, 'squad circle');
    }
  };

  const handleTestReminder = async (kind: 'workout' | 'hydration' | 'bedtime') => {
    if (!activeUser) return;
    const first = activeUser.name.trim().split(/\s+/)[0] || activeUser.name;
    const sleepTarget = calculateSleepTargetHours(activeUser.gender);
    const todaySplit = activeUser.split[getTodaySplitDayIndex()] ?? activeUser.split[0];

    let title = '';
    let body = '';

    if (kind === 'workout') {
      title = `Gym Freak · ${activeUser.schedule.workoutTime} Session Alert`;
      body = `${first}, it's time for ${todaySplit.title}. ${activeUser.quotes[0] ?? ''}`;
    } else if (kind === 'hydration') {
      title = 'Gym Freak · Hydration & Step Ping';
      body = `Drink 300ml water and take 1,000 steps right now, ${first}.`;
    } else {
      title = 'Gym Freak · Bedtime Wind-Down';
      body = `Recovery builds the physique, ${first}. ${sleepTarget.toFixed(1)} hours starts soon.`;
    }

    pushToast({ title, body, category: 'alert' });

    const updated = db.updateUser(activeUser.id, (u) => ({
      ...u,
      notifications: [
        {
          id: `n-test-${Date.now()}`,
          title,
          body,
          timestamp: 'Just now',
          read: false,
          category: kind === 'bedtime' ? 'sleep' : kind === 'hydration' ? 'hydration' : 'workout',
        },
        ...u.notifications.slice(0, 14),
      ],
    }));
    syncUsers(updated);
    if (updated) {
      const writeRes = await syncProfileToSupabase(updated);
      trackWriteResult(writeRes, 'profile');
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      try {
        if (Notification.permission === 'default') {
          await Notification.requestPermission();
        }
        if (Notification.permission === 'granted') {
          new Notification(title, { body });
        }
      } catch {
        // Toast preview already shown above
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#171923] text-[#F4F6FB]">
      <AnimatePresence>{showSplash && <SplashScreen />}</AnimatePresence>

      <div className="max-w-[430px] mx-auto min-h-screen bg-[#171923] text-[#F4F6FB] relative overflow-x-hidden shadow-[0_24px_64px_#0D0E14] border-x border-white/[0.03]">
        {supabaseErrorBanner && (
          <div
            role="alert"
            className="sticky top-0 z-50 px-3 py-2.5 bg-[#1B1D29]/95 border-b border-[#FF3E8D]/40 text-xs text-[#F4F6FB] flex items-start justify-between gap-2 backdrop-blur-md"
          >
            <div className="flex items-start gap-2 min-w-0">
              <AlertTriangle className="w-4 h-4 text-[#FF6B6B] shrink-0 mt-0.5" />
              <span className="leading-snug break-words">{supabaseErrorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setSupabaseErrorBanner(null)}
              aria-label="Dismiss Supabase error banner"
              className="text-[#7C829D] hover:text-[#F4F6FB] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <ToastOverlay
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
          theme={theme}
        />

        {isAuthLoading ? (
          <div className="min-h-screen flex flex-col items-center justify-center px-5 py-10 space-y-6">
            <NeuDumbbellLoader
              title="Syncing Athlete Profile"
              subtitle="Loading your routine, theme & 30-day progress logs..."
            />
            <div className="w-full max-w-[360px]">
              <NeuSkeletonCards count={2} />
            </div>
          </div>
        ) : (
          <>
            {viewMode === 'auth' && (
              <AuthScreen
                onEmailSignIn={handleEmailSignIn}
                onStartOnboarding={handleStartOnboarding}
              />
            )}

            {viewMode === 'onboarding' && (
              <OnboardingWizard
                initialEmail={onboardingPrefill.email}
                initialPassword={onboardingPrefill.password}
                onCancel={() => setViewMode(activeUser ? 'app' : 'auth')}
                onComplete={handleOnboardingComplete}
              />
            )}

            {viewMode === 'app' && activeUser && (
          <>
            <TopBar
              activeUser={activeUser}
              theme={theme}
              connectionStatus={connectionStatus}
              onMarkNotificationsRead={async () => {
                const updated = db.markNotificationsRead(activeUser.id);
                syncUsers(updated);
                if (updated) {
                  const res = await syncProfileToSupabase(updated);
                  trackWriteResult(res, 'notifications');
                }
              }}
            />

            <main className={restTimer.active ? 'pb-16' : ''}>
              <motion.div
                key={activeTab}
                initial={false}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.14 }}
              >
                  {activeTab === 'home' && (
                <DashboardTab
                  user={activeUser}
                  theme={theme}
                  todayDayIndex={todayDayIndex}
                  onUpdateWater={(delta, reset) => {
                    const updated = db.updateWater(activeUser.id, delta, reset);
                    syncUsers(updated);
                    if (updated) {
                      scheduleDebouncedDailyLogSync(updated, {
                        contextLabel: 'water intake',
                        onResult: trackWriteResult,
                      });
                    }
                  }}
                  onUpdateSteps={(delta) => {
                    const updated = db.updateSteps(activeUser.id, delta);
                    syncUsers(updated);
                    if (updated) {
                      scheduleDebouncedDailyLogSync(updated, {
                        contextLabel: 'steps',
                        onResult: trackWriteResult,
                      });
                    }
                  }}
                  onUpdateSleep={(delta) => {
                    const updated = db.updateSleep(activeUser.id, delta);
                    syncUsers(updated);
                    if (updated) {
                      scheduleDebouncedDailyLogSync(updated, {
                        contextLabel: 'sleep hours',
                        onResult: trackWriteResult,
                      });
                    }
                  }}
                  onStartSession={async (dayIdx) => {
                    setSelectedWorkoutDay(dayIdx);
                    const updated = db.updateUser(activeUser.id, (u) => ({
                      ...u,
                      currentSplitDay: dayIdx,
                    }));
                    syncUsers(updated);
                    setActiveTab('workout');
                    if (updated) {
                      const res = await syncProfileToSupabase(updated);
                      trackWriteResult(res, 'split selection');
                    }
                  }}
                />
              )}

              {activeTab === 'workout' && (
                <WorkoutTab
                  user={activeUser}
                  theme={theme}
                  selectedDayIndex={selectedWorkoutDay}
                  todayDayIndex={todayDayIndex}
                  restTimer={restTimer}
                  onStartRestTimer={startRestTimer}
                  onToggleRestTimer={toggleRestTimer}
                  onAdjustRestTimer={adjustRestTimer}
                  onResetRestTimer={resetRestTimer}
                  onSelectDay={async (dayIdx) => {
                    setSelectedWorkoutDay(dayIdx);
                    const updated = db.updateUser(activeUser.id, (u) => ({
                      ...u,
                      currentSplitDay: dayIdx,
                    }));
                    syncUsers(updated);
                    if (updated) {
                      const res = await syncProfileToSupabase(updated);
                      trackWriteResult(res, 'split selection');
                    }
                  }}
                  onToggleWarmupDrill={(dayIdx, drillId) => {
                    const updated = db.toggleWarmupDrill(activeUser.id, dayIdx, drillId);
                    syncUsers(updated);
                    if (updated) {
                      scheduleDebouncedDailyLogSync(updated, {
                        dayIndex: dayIdx,
                        includePlan: true,
                        contextLabel: 'warmup checklist',
                        onResult: trackWriteResult,
                      });
                    }
                  }}
                  onToggleCardioFinisher={(dayIdx) => {
                    const updated = db.toggleCardioFinisher(activeUser.id, dayIdx);
                    syncUsers(updated);
                    if (updated) {
                      scheduleDebouncedDailyLogSync(updated, {
                        dayIndex: dayIdx,
                        includePlan: true,
                        contextLabel: 'cardio finisher',
                        onResult: trackWriteResult,
                      });
                    }
                  }}
                  onUpdateSet={(dayIdx, exId, setId, patch) => {
                    const updated = db.updateExerciseSet(
                      activeUser.id,
                      dayIdx,
                      exId,
                      setId,
                      patch
                    );
                    syncUsers(updated);
                    if (updated) {
                      scheduleDebouncedDailyLogSync(updated, {
                        dayIndex: dayIdx,
                        includePlan: true,
                        delayMs: 800,
                        contextLabel: 'exercise set',
                        onResult: trackWriteResult,
                      });
                    }
                  }}
                  onAddSet={(dayIdx, exId) => {
                    const updated = db.addExerciseSet(activeUser.id, dayIdx, exId);
                    syncUsers(updated);
                    if (updated) {
                      scheduleDebouncedDailyLogSync(updated, {
                        dayIndex: dayIdx,
                        includePlan: true,
                        delayMs: 800,
                        contextLabel: 'add exercise set',
                        onResult: trackWriteResult,
                      });
                    }
                  }}
                  onFinishWorkout={async (dayIdx) => {
                    await flushDebouncedDailyLogSync();
                    const updated = db.completeWorkoutDay(activeUser.id, dayIdx);
                    syncUsers(updated);
                    if (updated) {
                      saveDaySnapshot(updated, dayIdx);
                      const [logRes, planRes, profRes] = await Promise.all([
                        syncDailyLogToSupabase(updated, dayIdx),
                        syncUserPlanToSupabase(updated),
                        syncProfileToSupabase(updated),
                      ]);
                      const failed = [logRes, planRes, profRes].find((r) => !r.ok);
                      trackWriteResult(failed ?? logRes, 'workout completion');

                      if (
                        updated.streakDays >= 2 &&
                        !hasStreakPopupShownToday(updated.id, todayDateKey)
                      ) {
                        markStreakPopupShownToday(updated.id, todayDateKey);
                        setStreakMilestoneModal({
                          open: true,
                          streakDays: updated.streakDays,
                        });
                        return true;
                      }
                    }
                    return false;
                  }}
                />
              )}

              {activeTab === 'progress' && (
                <ProgressTab
                  user={activeUser}
                  theme={theme}
                  onLogMeasurements={async (entry) => {
                    const updated = db.logBodyMeasurement(activeUser.id, entry);
                    syncUsers(updated);
                    pushToast({
                      title: 'Measurements Logged',
                      body: `Updated body weight to ${entry.weightKg} kg and synced physique graph.`,
                      category: 'success',
                    });
                    if (updated) {
                      const [profRes, logRes] = await Promise.all([
                        syncProfileToSupabase(updated),
                        syncDailyLogToSupabase(updated),
                      ]);
                      trackWriteResult(profRes.ok ? logRes : profRes, 'body measurements');
                    }
                  }}
                />
              )}

              {activeTab === 'squad' && (
                <SquadTab
                  activeUser={activeUser}
                  allUsers={users}
                  theme={theme}
                  onSupabaseError={(err) => setSupabaseErrorBanner(err)}
                  onSyncRemoteUsers={(remoteUsers) => {
                    const merged = db.mergeRemoteUsers(remoteUsers);
                    setUsers(merged);
                  }}
                  onToggleSquadMember={handleToggleSquadMember}
                  onSendHype={(targetId) => {
                    const res = db.sendHype(activeUser.id, targetId);
                    setUsers(res.users);
                    const refreshedActive =
                      res.users.find((u) => u.id === activeUser.id) ?? activeUser;
                    setActiveUser(refreshedActive);
                    pushToast({
                      title: 'Hype Surge Delivered',
                      body: `You sent an energy boost to ${res.targetName}.`,
                      category: 'hype',
                    });
                  }}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileTab
                  key={activeUser.id}
                  user={activeUser}
                  theme={theme}
                  onUpdateProfileAndPlan={async (patch) => {
                    const updated = db.updateUser(activeUser.id, (u) => ({
                      ...u,
                      gender: u.gender,
                      metrics: patch.metrics,
                      goal: patch.goal,
                      schedule: patch.schedule,
                      split: patch.split,
                      quotes: patch.quotes,
                      blueprintSource: patch.blueprintSource,
                      planVersion: patch.planVersion,
                    }));
                    syncUsers(updated);
                    if (updated) {
                      const [profRes, planRes] = await Promise.all([
                        syncProfileToSupabase(updated),
                        syncUserPlanToSupabase(updated),
                      ]);
                      trackWriteResult(profRes.ok ? planRes : profRes, 'routine blueprint');
                    }
                    pushToast({
                      title: 'Custom Blueprint Updated',
                      body: `New split active (${patch.goal}): ${patch.split[0]?.title ?? 'Day 1'}`,
                      category: 'success',
                    });
                  }}
                  onUpdateReminders={async (reminders: ReminderSettings) => {
                    const updated = db.updateReminders(activeUser.id, reminders);
                    syncUsers(updated);
                    if (updated) {
                      const writeRes = await syncProfileToSupabase(updated);
                      trackWriteResult(writeRes, 'reminder preferences');
                    }
                  }}
                  onTestReminder={handleTestReminder}
                  onSignOut={handleSignOut}
                />
              )}
                </motion.div>
            </main>

            <FloatingRestTimer
              timer={restTimer}
              theme={theme}
              onTogglePause={toggleRestTimer}
              onAdjustSeconds={adjustRestTimer}
              onDismiss={dismissRestTimer}
            />

            <BottomNav
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              theme={theme}
            />

            <MissedDayModal
              open={Boolean(missedDayModal?.open)}
              todayDayName={missedDayModal?.todayDayName ?? 'Today'}
              missedDayName={missedDayModal?.missedDayName ?? 'Yesterday'}
              theme={theme}
              onDismiss={() => {
                setMissedDayModal(null);
                setSelectedWorkoutDay(todayDayIndex);
                setActiveTab('workout');
              }}
            />

            <StreakMilestoneModal
              open={Boolean(streakMilestoneModal?.open)}
              streakDays={streakMilestoneModal?.streakDays ?? activeUser.streakDays}
              theme={theme}
              onDismiss={() => setStreakMilestoneModal(null)}
            />
          </>
        )}
          </>
        )}
      </div>
    </div>
  );
}
