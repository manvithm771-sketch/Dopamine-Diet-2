import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppDestination,
  AppRestriction,
  AppUsageRecord,
  DailyReelCount,
  DayStats,
  FocusModeState,
  FocusProfile,
  FocusSessionRecord,
  LaunchableApp,
  PermissionsState,
  ReelEvent,
  RestrictionGroup,
  TrackingState,
  UsageOverview,
  WellbeingConfig,
} from '../types/models';
import {
  getLocalMidnightMs,
  getMondayMidnightMs,
  getMonthStartMs,
  toLocalDateKey,
} from '../core/format';
import { Detector, ReelsContext, SignalRecorder, UiSignal } from '../core/detector';
import { detectSystemApps } from '../core/systemApps';
import { INSTALLED_APPS, createSeedData } from './seed';

const STORAGE_KEY = 'dopamine_diet_state_v1';

interface PersistedState {
  reelEvents: ReelEvent[];
  usageRecords: AppUsageRecord[];
  restrictions: AppRestriction[];
  restrictionGroups: RestrictionGroup[];
  wellbeing: WellbeingConfig;
  focusProfiles: FocusProfile[];
  focusMode: FocusModeState;
  focusSessions: FocusSessionRecord[];
  permissions: PermissionsState;
  is24h: boolean;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const seed = createSeedData();
      return {
        reelEvents: parsed.reelEvents ?? seed.reelEvents,
        usageRecords: parsed.usageRecords ?? seed.usageRecords,
        restrictions: parsed.restrictions ?? seed.restrictions,
        restrictionGroups: parsed.restrictionGroups ?? seed.restrictionGroups,
        wellbeing: parsed.wellbeing ?? seed.wellbeing,
        focusProfiles: parsed.focusProfiles ?? seed.focusProfiles,
        focusMode: parsed.focusMode ?? seed.focusMode,
        focusSessions: parsed.focusSessions ?? seed.focusSessions,
        permissions: parsed.permissions ?? seed.permissions,
        is24h: parsed.is24h ?? false,
      };
    }
  } catch {
    // ignore corrupt storage and fall back to seed
  }
  return {
    ...createSeedData(),
    is24h: false,
  };
}

interface DopamineDietContextValue {
  destination: AppDestination;
  setDestination: (dest: AppDestination) => void;
  settingsSubView: 'main' | 'focus' | 'apps';
  setSettingsSubView: (view: 'main' | 'focus' | 'apps') => void;
  nowMs: number;
  is24h: boolean;
  setIs24h: (value: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Scroll / Reels
  reelEvents: ReelEvent[];
  todayStats: DayStats;
  usageOverview: UsageOverview;
  dailyCounts: DailyReelCount[];
  lastEventAt: number | null;
  tracking: TrackingState;
  setTracking: (state: TrackingState) => void;
  simulateReelSwipe: (platform: 'instagram' | 'youtube') => void;
  replayCaptureJson: (rawJson: string) => { imported: number; error?: string };
  exportDebugCapture: () => { filename: string; content: string };

  // Screen time & usage
  systemApps: LaunchableApp[];
  usageRecords: AppUsageRecord[];
  logAppUsage: (packageName: string, addSeconds: number, addMobileKb?: number, addWifiKb?: number) => void;

  // App restrictions & wellbeing
  restrictions: AppRestriction[];
  restrictionGroups: RestrictionGroup[];
  wellbeing: WellbeingConfig;
  saveAppRestriction: (rule: AppRestriction) => void;
  deleteAppRestriction: (packageName: string) => void;
  saveRestrictionGroup: (group: Omit<RestrictionGroup, 'id'> & { id?: number }) => void;
  deleteRestrictionGroup: (groupId: number) => void;
  saveWellbeing: (config: WellbeingConfig) => void;

  // Focus sessions
  focusMode: FocusModeState;
  focusProfiles: FocusProfile[];
  focusSessions: FocusSessionRecord[];
  activeFocusSession: FocusSessionRecord | null;
  completedSessionSnapshot: FocusSessionRecord | null;
  clearCompletedSessionSnapshot: () => void;
  startFocusSession: (sessionType: number) => void;
  finishFocusSession: (successful: boolean) => void;
  saveFocusProfile: (profile: FocusProfile) => void;
  saveFocusReflection: (reflection: string) => void;

  // Permissions & data lifecycle
  permissions: PermissionsState;
  updatePermissions: (patch: Partial<PermissionsState>) => void;
  resetAllData: (mode: 'empty' | 'sample') => void;
}

const DopamineDietContext = createContext<DopamineDietContextValue | null>(null);

export const DopamineDietProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [systemApps, setSystemApps] = useState<LaunchableApp[]>(INSTALLED_APPS);
  const [destination, setDestination] = useState<AppDestination>('scroll');
  const [settingsSubView, setSettingsSubView] = useState<'main' | 'focus' | 'apps'>('main');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [completedSessionSnapshot, setCompletedSessionSnapshot] =
    useState<FocusSessionRecord | null>(null);

  const detectorRef = useRef(new Detector());
  const recorderRef = useRef(new SignalRecorder(2000));
  const simCountersRef = useRef({ igIndex: 0, ytSeq: 0, sessionId: Date.now() });
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Detect installed apps / icons from host browser/system environment when supported
  useEffect(() => {
    let active = true;
    detectSystemApps().then((apps) => {
      if (active) setSystemApps(apps);
    });
    return () => {
      active = false;
    };
  }, []);

  // 1-second global clock tick aligned with Kotlin rememberNowMillis()
  useEffect(() => {
    let timeoutId: number;
    const scheduleTick = () => {
      const current = Date.now();
      setNowMs(current);
      const delay = 1000 - (current % 1000);
      timeoutId = window.setTimeout(scheduleTick, delay);
    };
    scheduleTick();
    return () => window.clearTimeout(timeoutId);
  }, []);

  const activeFocusSession = useMemo(
    () => state.focusSessions.find((s) => s.state === 0) ?? null,
    [state.focusSessions]
  );

  // Auto-complete expired timed focus session (mirrors NativeFocusRepository.completeIfExpired)
  useEffect(() => {
    if (!activeFocusSession || activeFocusSession.durationSecs <= 0) return;
    const elapsed = Math.max(
      0,
      Math.floor((nowMs - activeFocusSession.startDateTimeEpochMillis) / 1000)
    );
    if (elapsed >= activeFocusSession.durationSecs) {
      const snapshot: FocusSessionRecord = {
        ...activeFocusSession,
        state: 1,
        durationSecs: activeFocusSession.durationSecs,
      };
      setCompletedSessionSnapshot(snapshot);
      setState((prev) => {
        const active = prev.focusSessions.find((s) => s.state === 0);
        if (!active) return prev;
        const todayMs = getLocalMidnightMs(nowMs);
        const yesterdayMs = todayMs - 86_400_000;
        let nextMode = prev.focusMode;
        if (nextMode.lastTimeStreakUpdatedEpochMillis < todayMs) {
          const lastDay = getLocalMidnightMs(nextMode.lastTimeStreakUpdatedEpochMillis);
          const streak = lastDay === yesterdayMs ? nextMode.currentStreak + 1 : 1;
          nextMode = {
            ...nextMode,
            currentStreak: streak,
            longestStreak: Math.max(nextMode.longestStreak, streak),
            lastTimeStreakUpdatedEpochMillis: todayMs,
          };
        }
        return {
          ...prev,
          focusMode: nextMode,
          focusSessions: prev.focusSessions.map((s) =>
            s.id === active.id
              ? { ...s, state: 1, durationSecs: active.durationSecs }
              : s
          ),
        };
      });
      showToast('Focus session completed.');
    }
  }, [activeFocusSession, nowMs, showToast]);

  // Scroll / Reel tracking derived metrics (mirrors ReelDao + ReelRepository)
  const todayMidnightMs = getLocalMidnightMs(nowMs);
  const weekStartMs = getMondayMidnightMs(0, nowMs);
  const monthStartMs = getMonthStartMs(nowMs);

  const todayStats = useMemo<DayStats>(() => {
    let count = 0;
    let shortsCount = 0;
    let lastAt: number | null = null;
    for (const ev of state.reelEvents) {
      if (lastAt === null || ev.wallClock > lastAt) lastAt = ev.wallClock;
      if (ev.wallClock >= todayMidnightMs) {
        if (ev.strategyId === ReelsContext.YOUTUBE_STRATEGY_ID) shortsCount += 1;
        else count += 1;
      }
    }
    return { count, shortsCount, lastAt };
  }, [state.reelEvents, todayMidnightMs]);

  const usageOverview = useMemo<UsageOverview>(() => {
    const thisWeek = { instagramReels: 0, youtubeShorts: 0 };
    const thisMonth = { instagramReels: 0, youtubeShorts: 0 };
    const total = { instagramReels: 0, youtubeShorts: 0 };

    for (const ev of state.reelEvents) {
      const isYt = ev.strategyId === ReelsContext.YOUTUBE_STRATEGY_ID;
      if (isYt) total.youtubeShorts += 1;
      else total.instagramReels += 1;

      if (ev.wallClock >= monthStartMs) {
        if (isYt) thisMonth.youtubeShorts += 1;
        else thisMonth.instagramReels += 1;
      }
      if (ev.wallClock >= weekStartMs) {
        if (isYt) thisWeek.youtubeShorts += 1;
        else thisWeek.instagramReels += 1;
      }
    }
    return { thisWeek, thisMonth, total };
  }, [state.reelEvents, monthStartMs, weekStartMs]);

  const dailyCounts = useMemo<DailyReelCount[]>(() => {
    const map = new Map<string, number>();
    for (const ev of state.reelEvents) {
      const day = toLocalDateKey(ev.wallClock);
      map.set(day, (map.get(day) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, total]) => ({ day, total }));
  }, [state.reelEvents]);

  const lastEventAt = todayStats.lastAt;

  const setTracking = useCallback((tracking: TrackingState) => {
    setState((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, tracking },
    }));
  }, []);

  const simulateReelSwipe = useCallback(
    (platform: 'instagram' | 'youtube') => {
      if (state.permissions.tracking !== 'On') {
        showToast('Tracking is paused. Enable Tracking to count new swipes.');
        return;
      }

      const now = Date.now();
      const detector = detectorRef.current;
      const recorder = recorderRef.current;

      if (platform === 'instagram') {
        if (detector.activePackage !== ReelsContext.PACKAGE) {
          const fg: UiSignal = {
            kind: 'Foreground',
            pkg: ReelsContext.PACKAGE,
            cls: 'com.instagram.mainactivity.InstagramMainActivity',
            t: now,
          };
          recorder.record(fg, detector.accept(fg));
          const sel: UiSignal = {
            kind: 'Selected',
            sourceId: ReelsContext.REELS_TAB_ID,
            t: now + 10,
          };
          recorder.record(sel, detector.accept(sel));
        }
        simCountersRef.current.igIndex += 1;
        const idx = simCountersRef.current.igIndex;
        const scrollSig: UiSignal = {
          kind: 'Scrolled',
          fromIndex: idx,
          toIndex: idx,
          itemCount: idx + 5,
          deltaY: 900,
          scrollY: idx * 900,
          sourceId: ReelsContext.PAGER_ID,
          sourceClass: 'androidx.viewpager2.widget.ViewPager2',
          t: now + 20,
        };
        const decisions = detector.accept(scrollSig);
        recorder.record(scrollSig, decisions);

        const confirmed = decisions.filter(
          (d): d is Extract<typeof d, { kind: 'ReelConfirmed' }> => d.kind === 'ReelConfirmed'
        );
        if (confirmed.length > 0) {
          setState((prev) => {
            const newEvents = confirmed.map((d, offset) => ({
              id: now + offset,
              sessionId: simCountersRef.current.sessionId,
              key: d.key,
              wallClock: now,
              strategyId: d.strategyId,
            }));
            return {
              ...prev,
              reelEvents: [...prev.reelEvents, ...newEvents],
            };
          });
        }
      } else {
        if (detector.activePackage !== ReelsContext.YOUTUBE_PACKAGE) {
          const fg: UiSignal = {
            kind: 'Foreground',
            pkg: ReelsContext.YOUTUBE_PACKAGE,
            cls: 'com.google.android.youtube.HomeActivity',
            t: now,
          };
          recorder.record(fg, detector.accept(fg));
        }
        simCountersRef.current.ytSeq += 1;
        // Bypass 700ms synthetic timestamp collision while still using real Detector
        const signalT = now + simCountersRef.current.ytSeq * 800;
        const scrollSig: UiSignal = {
          kind: 'Scrolled',
          fromIndex: -1,
          toIndex: -1,
          itemCount: -1,
          deltaY: 1120,
          scrollY: simCountersRef.current.ytSeq * 1120,
          sourceId: ReelsContext.YOUTUBE_PAGER_ID,
          sourceClass: 'androidx.recyclerview.widget.RecyclerView',
          t: signalT,
        };
        const decisions = detector.accept(scrollSig);
        recorder.record(scrollSig, decisions);

        const confirmed = decisions.filter(
          (d): d is Extract<typeof d, { kind: 'ReelConfirmed' }> => d.kind === 'ReelConfirmed'
        );
        if (confirmed.length > 0) {
          setState((prev) => {
            const newEvents = confirmed.map((d, offset) => ({
              id: now + offset,
              sessionId: simCountersRef.current.sessionId + 1,
              key: d.key,
              wallClock: now,
              strategyId: d.strategyId,
            }));
            return {
              ...prev,
              reelEvents: [...prev.reelEvents, ...newEvents],
            };
          });
        }
      }
    },
    [state.permissions.tracking, showToast]
  );

  const replayCaptureJson = useCallback((rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson) as { entries?: Array<Record<string, unknown>> };
      const entries = Array.isArray(parsed.entries) ? parsed.entries : [];
      if (entries.length === 0) {
        return { imported: 0, error: 'No signal entries found in JSON.' };
      }

      const replayDetector = new Detector();
      const now = Date.now();
      const sessionId = now;
      const newEvents: ReelEvent[] = [];

      entries.forEach((entry, idx) => {
        const sigType = String(entry.sig ?? '');
        const t = Number(entry.t ?? idx * 100);
        let signal: UiSignal | null = null;

        if (sigType === 'Foreground') {
          signal = {
            kind: 'Foreground',
            pkg: String(entry.pkg ?? ''),
            cls: entry.cls ? String(entry.cls) : null,
            t,
          };
        } else if (sigType === 'WindowState') {
          signal = {
            kind: 'WindowState',
            cls: entry.cls ? String(entry.cls) : null,
            rootDescHash: Number(entry.rootDescHash ?? 0),
            t,
          };
        } else if (sigType === 'Selected') {
          signal = {
            kind: 'Selected',
            sourceId: entry.sourceId ? String(entry.sourceId) : null,
            t,
          };
        } else if (sigType === 'Scrolled') {
          signal = {
            kind: 'Scrolled',
            fromIndex: Number(entry.from ?? -1),
            toIndex: Number(entry.to ?? -1),
            itemCount: Number(entry.count ?? -1),
            deltaY: Number(entry.dy ?? 0),
            scrollY: Number(entry.sy ?? 0),
            sourceId: entry.sourceId ? String(entry.sourceId) : null,
            sourceClass: entry.sourceClass ? String(entry.sourceClass) : null,
            t,
          };
        }

        if (signal) {
          const decisions = replayDetector.accept(signal);
          recorderRef.current.record(signal, decisions);
          for (const d of decisions) {
            if (d.kind === 'ReelConfirmed') {
              newEvents.push({
                id: now + newEvents.length + 1,
                sessionId,
                key: d.key,
                wallClock: now,
                strategyId: d.strategyId,
              });
            }
          }
        }
      });

      if (newEvents.length > 0) {
        setState((prev) => ({
          ...prev,
          reelEvents: [...prev.reelEvents, ...newEvents],
        }));
      }
      return { imported: newEvents.length };
    } catch (e) {
      return {
        imported: 0,
        error: e instanceof Error ? e.message : 'Invalid capture JSON.',
      };
    }
  }, []);

  const exportDebugCapture = useCallback(() => {
    const ts = Date.now();
    const filename = `reel-capture-${ts}.json`;
    const content = recorderRef.current.exportJson({
      platform: 'web',
      userAgent: navigator.userAgent,
      exportedAt: String(ts),
    });
    return { filename, content };
  }, []);

  // Screen time logging helper
  const logAppUsage = useCallback(
    (packageName: string, addSeconds: number, addMobileKb = 0, addWifiKb = 0) => {
      const todayDate = getLocalMidnightMs(Date.now());
      setState((prev) => {
        const existingIndex = prev.usageRecords.findIndex(
          (r) => r.packageName === packageName && r.dateEpochMillis === todayDate
        );
        if (existingIndex >= 0) {
          const updated = [...prev.usageRecords];
          const curr = updated[existingIndex];
          updated[existingIndex] = {
            ...curr,
            screenTime: curr.screenTime + addSeconds,
            mobileData: curr.mobileData + addMobileKb,
            wifiData: curr.wifiData + addWifiKb,
          };
          return { ...prev, usageRecords: updated };
        }
        return {
          ...prev,
          usageRecords: [
            ...prev.usageRecords,
            {
              packageName,
              dateEpochMillis: todayDate,
              screenTime: addSeconds,
              mobileData: addMobileKb,
              wifiData: addWifiKb,
            },
          ],
        };
      });
    },
    []
  );

  // Restrictions & Wellbeing CRUD
  const saveAppRestriction = useCallback(
    (rule: AppRestriction) => {
      setState((prev) => {
        const filtered = prev.restrictions.filter((r) => r.appPackage !== rule.appPackage);
        return { ...prev, restrictions: [...filtered, rule] };
      });
      showToast('Restriction rule saved.');
    },
    [showToast]
  );

  const deleteAppRestriction = useCallback(
    (packageName: string) => {
      setState((prev) => ({
        ...prev,
        restrictions: prev.restrictions.filter((r) => r.appPackage !== packageName),
      }));
      showToast('Restriction rule removed.');
    },
    [showToast]
  );

  const saveRestrictionGroup = useCallback(
    (groupInput: Omit<RestrictionGroup, 'id'> & { id?: number }) => {
      setState((prev) => {
        const groupId = groupInput.id && groupInput.id > 0 ? groupInput.id : Date.now();
        const nextGroup: RestrictionGroup = {
          id: groupId,
          groupName: groupInput.groupName.trim(),
          timerSec: groupInput.timerSec,
          distractingApps: groupInput.distractingApps,
        };
        const groups =
          prev.restrictionGroups.some((g) => g.id === groupId)
            ? prev.restrictionGroups.map((g) => (g.id === groupId ? nextGroup : g))
            : [...prev.restrictionGroups, nextGroup];

        // Sync associatedGroupId on app restrictions
        const selectedSet = new Set(nextGroup.distractingApps);
        const existingMap = new Map(prev.restrictions.map((r) => [r.appPackage, r]));
        for (const r of prev.restrictions) {
          if (r.associatedGroupId === groupId && !selectedSet.has(r.appPackage)) {
            existingMap.set(r.appPackage, { ...r, associatedGroupId: null });
          }
        }
        for (const pkg of nextGroup.distractingApps) {
          const prevRule = existingMap.get(pkg);
          existingMap.set(pkg, {
            appPackage: pkg,
            timerSec: prevRule?.timerSec ?? nextGroup.timerSec,
            launchLimit: prevRule?.launchLimit ?? 0,
            associatedGroupId: groupId,
            reminderType: prevRule?.reminderType ?? 'toast',
          });
        }

        return {
          ...prev,
          restrictionGroups: groups,
          restrictions: Array.from(existingMap.values()),
        };
      });
      showToast('Restriction group saved.');
    },
    [showToast]
  );

  const deleteRestrictionGroup = useCallback(
    (groupId: number) => {
      setState((prev) => ({
        ...prev,
        restrictionGroups: prev.restrictionGroups.filter((g) => g.id !== groupId),
        restrictions: prev.restrictions.map((r) =>
          r.associatedGroupId === groupId ? { ...r, associatedGroupId: null } : r
        ),
      }));
      showToast('Restriction group deleted.');
    },
    [showToast]
  );

  const saveWellbeing = useCallback(
    (wellbeing: WellbeingConfig) => {
      setState((prev) => ({ ...prev, wellbeing }));
      showToast('Wellbeing rules saved.');
    },
    [showToast]
  );

  // Focus sessions CRUD (mirrors NativeFocusRepository)
  const startFocusSession = useCallback(
    (sessionType: number) => {
      if (activeFocusSession) {
        showToast('A focus session is already active.');
        return;
      }
      const profile = state.focusProfiles.find((p) => p.sessionType === sessionType);
      if (!profile || profile.distractingApps.length === 0) {
        showToast('Choose at least one distracting app in this focus profile first.');
        return;
      }
      if (!state.permissions.usageAccess || !state.permissions.overlayAccess) {
        showToast('Enable Usage access and Focus overlays in Settings before starting.');
        return;
      }
      const now = Date.now();
      const newSession: FocusSessionRecord = {
        id: now,
        type: sessionType,
        state: 0,
        startDateTimeEpochMillis: now,
        durationSecs: Math.max(0, profile.sessionDuration),
        reflection: '',
      };
      setState((prev) => ({
        ...prev,
        focusMode: { ...prev.focusMode, sessionType },
        focusSessions: [newSession, ...prev.focusSessions],
      }));
      showToast('Focus session started.');
    },
    [activeFocusSession, state.focusProfiles, state.permissions, showToast]
  );

  const saveFocusReflection = useCallback(
    (reflection: string) => {
      setState((prev) => {
        const active = prev.focusSessions.find((s) => s.state === 0);
        if (!active) return prev;
        return {
          ...prev,
          focusSessions: prev.focusSessions.map((s) =>
            s.id === active.id ? { ...s, reflection } : s
          ),
        };
      });
      showToast('Focus reflection saved.');
    },
    [showToast]
  );

  const finishFocusSession = useCallback(
    (successful: boolean) => {
      const active = state.focusSessions.find((s) => s.state === 0);
      if (!active) return;
      const now = Date.now();
      const elapsed = Math.max(
        0,
        Math.floor((now - active.startDateTimeEpochMillis) / 1000)
      );
      const planned = Math.max(0, active.durationSecs);
      const profile = state.focusProfiles.find((p) => p.sessionType === active.type);

      if (!successful && profile?.enforceSession && planned > 0 && elapsed < planned) {
        showToast('This focus profile does not allow ending the session early.');
        return;
      }
      if (successful && planned > 0 && elapsed < planned) {
        showToast('This timed focus session has not reached its duration.');
        return;
      }

      const actualDuration = planned > 0 ? Math.min(elapsed, planned) : elapsed;
      const nextState: 1 | 2 = successful ? 1 : 2;
      if (successful) {
        setCompletedSessionSnapshot({
          ...active,
          state: 1,
          durationSecs: actualDuration,
        });
      }

      setState((prev) => {
        let nextMode = prev.focusMode;
        if (successful) {
          const todayMs = getLocalMidnightMs(now);
          const yesterdayMs = todayMs - 86_400_000;
          if (nextMode.lastTimeStreakUpdatedEpochMillis < todayMs) {
            const lastDay = getLocalMidnightMs(nextMode.lastTimeStreakUpdatedEpochMillis);
            const streak = lastDay === yesterdayMs ? nextMode.currentStreak + 1 : 1;
            nextMode = {
              ...nextMode,
              currentStreak: streak,
              longestStreak: Math.max(nextMode.longestStreak, streak),
              lastTimeStreakUpdatedEpochMillis: todayMs,
            };
          }
        }
        return {
          ...prev,
          focusMode: nextMode,
          focusSessions: prev.focusSessions.map((s) =>
            s.id === active.id
              ? { ...s, state: nextState, durationSecs: actualDuration }
              : s
          ),
        };
      });
      showToast(successful ? 'Focus session completed.' : 'Focus session ended.');
    },
    [state.focusSessions, state.focusProfiles, showToast]
  );

  const saveFocusProfile = useCallback(
    (profile: FocusProfile) => {
      if (activeFocusSession) {
        showToast('Finish the active focus session before editing profiles.');
        return;
      }
      setState((prev) => {
        const exists = prev.focusProfiles.some((p) => p.sessionType === profile.sessionType);
        const focusProfiles = exists
          ? prev.focusProfiles.map((p) =>
              p.sessionType === profile.sessionType ? profile : p
            )
          : [...prev.focusProfiles, profile];
        return { ...prev, focusProfiles };
      });
      showToast('Focus profile saved.');
    },
    [activeFocusSession, showToast]
  );

  const updatePermissions = useCallback((patch: Partial<PermissionsState>) => {
    setState((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, ...patch },
    }));
  }, []);

  const resetAllData = useCallback(
    (mode: 'empty' | 'sample') => {
      if (mode === 'sample') {
        setState({ ...createSeedData(), is24h: state.is24h });
        showToast('Sample wellbeing data restored.');
      } else {
        setState({
          reelEvents: [],
          usageRecords: [],
          restrictions: [],
          restrictionGroups: [],
          wellbeing: {
            allowedShortsTimeSec: 1800,
            blockedFeatures: [],
            blockNsfwSites: false,
            blockedWebsites: [],
            nsfwWebsites: [],
          },
          focusProfiles: [],
          focusMode: {
            sessionType: 0,
            longestStreak: 0,
            currentStreak: 0,
            lastTimeStreakUpdatedEpochMillis: 0,
          },
          focusSessions: [],
          permissions: {
            tracking: 'Off',
            usageAccess: true,
            overlayAccess: true,
            notificationsAllowed: true,
            batteryOptimizationIgnored: true,
          },
          is24h: state.is24h,
        });
        showToast('All local data cleared.');
      }
    },
    [state.is24h, showToast]
  );

  const setIs24h = useCallback((is24h: boolean) => {
    setState((prev) => ({ ...prev, is24h }));
  }, []);

  const value: DopamineDietContextValue = {
    destination,
    setDestination,
    settingsSubView,
    setSettingsSubView,
    nowMs,
    is24h: state.is24h,
    setIs24h,
    toastMessage,
    showToast,
    reelEvents: state.reelEvents,
    todayStats,
    usageOverview,
    dailyCounts,
    lastEventAt,
    tracking: state.permissions.tracking,
    setTracking,
    simulateReelSwipe,
    replayCaptureJson,
    exportDebugCapture,
    systemApps,
    usageRecords: state.usageRecords,
    logAppUsage,
    restrictions: state.restrictions,
    restrictionGroups: state.restrictionGroups,
    wellbeing: state.wellbeing,
    saveAppRestriction,
    deleteAppRestriction,
    saveRestrictionGroup,
    deleteRestrictionGroup,
    saveWellbeing,
    focusMode: state.focusMode,
    focusProfiles: state.focusProfiles,
    focusSessions: state.focusSessions,
    activeFocusSession,
    completedSessionSnapshot,
    clearCompletedSessionSnapshot: () => setCompletedSessionSnapshot(null),
    startFocusSession,
    finishFocusSession,
    saveFocusProfile,
    saveFocusReflection,
    permissions: state.permissions,
    updatePermissions,
    resetAllData,
  };

  return (
    <DopamineDietContext.Provider value={value}>{children}</DopamineDietContext.Provider>
  );
};

export function useDopamineDiet() {
  const ctx = useContext(DopamineDietContext);
  if (!ctx) throw new Error('useDopamineDiet must be used inside DopamineDietProvider');
  return ctx;
}
