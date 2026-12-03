export type AppDestination = 'scroll' | 'screen-time' | 'settings';

export type TrackingState = 'On' | 'Stalled' | 'Off';

export interface ReelEvent {
  id: number;
  sessionId: number;
  key: number;
  wallClock: number;
  strategyId: string;
}

export interface DayStats {
  count: number;
  shortsCount: number;
  lastAt: number | null;
}

export interface DailyReelCount {
  day: string; // YYYY-MM-DD
  total: number;
}

export interface PeriodCounts {
  instagramReels: number;
  youtubeShorts: number;
}

export interface UsageOverview {
  thisWeek: PeriodCounts;
  thisMonth: PeriodCounts;
  total: PeriodCounts;
}

export interface AppUsageRecord {
  packageName: string;
  dateEpochMillis: number; // local midnight epoch ms
  screenTime: number; // seconds
  mobileData: number; // kilobytes
  wifiData: number; // kilobytes
}

export interface AppUsageSummary {
  packageName: string;
  totalScreenTime: number;
  totalMobileData: number;
  totalWifiData: number;
}

export interface DailyUsageSummary {
  dateEpochMillis: number;
  totalScreenTime: number;
  totalMobileData: number;
  totalWifiData: number;
}

export type ReminderType = 'none' | 'toast' | 'notification' | 'modalSheet';

export interface AppRestriction {
  appPackage: string;
  timerSec: number;
  launchLimit: number;
  associatedGroupId: number | null;
  reminderType: ReminderType;
}

export interface RestrictionGroup {
  id: number;
  groupName: string;
  timerSec: number;
  distractingApps: string[];
}

export type PlatformFeatureKey =
  | 'instagramReels'
  | 'instagramExplore'
  | 'snapchatSpotlight'
  | 'snapchatDiscover'
  | 'facebookReels'
  | 'redditShorts'
  | 'youtubeShorts';

export interface WellbeingConfig {
  allowedShortsTimeSec: number;
  blockedFeatures: PlatformFeatureKey[];
  blockNsfwSites: boolean;
  blockedWebsites: string[];
  nsfwWebsites: string[];
}

export interface FocusModeState {
  sessionType: number;
  longestStreak: number;
  currentStreak: number;
  lastTimeStreakUpdatedEpochMillis: number;
}

export interface FocusProfile {
  sessionType: number;
  sessionDuration: number; // seconds, 0 = open-ended
  enforceSession: boolean;
  shouldStartDnd: boolean;
  distractingApps: string[];
}

export type FocusSessionState = 0 | 1 | 2; // 0 = active, 1 = completed, 2 = ended early

export interface FocusSessionRecord {
  id: number;
  type: number;
  state: FocusSessionState;
  startDateTimeEpochMillis: number;
  durationSecs: number;
  reflection: string;
}

export interface LaunchableApp {
  packageName: string;
  label: string;
  category: string;
  isImportantSystemApp: boolean;
}

export interface PermissionsState {
  tracking: TrackingState;
  usageAccess: boolean;
  overlayAccess: boolean;
  notificationsAllowed: boolean;
  batteryOptimizationIgnored: boolean;
}
