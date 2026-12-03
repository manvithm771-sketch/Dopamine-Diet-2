import {
  AppUsageSummary,
  PlatformFeatureKey,
  ReminderType,
} from '../types/models';

export function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const remainingSeconds = safeSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${remainingSeconds}s`;
  return `${remainingSeconds}s`;
}

export function formatDataUsage(kilobytes: number): string {
  const kb = Math.max(0, kilobytes);
  if (kb < 1024) return `${kb} KB`;
  if (kb < 1_048_576) return `${Math.floor(kb / 1024)} MB`;
  return `${(kb / 1_048_576).toFixed(2)} GB`;
}

export function formatClock(ms: number, is24h: boolean): string {
  const d = new Date(ms);
  const h24 = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  const s = String(d.getSeconds()).padStart(2, '0');
  if (is24h) {
    return `${String(h24).padStart(2, '0')}:${m}:${s}`;
  }
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m}:${s}`;
}

export function formatAmPm(ms: number, is24h: boolean): string | null {
  if (is24h) return null;
  return new Date(ms).getHours() >= 12 ? 'PM' : 'AM';
}

export function formatAgo(thenMs: number, nowMs: number): string {
  const mins = Math.floor((nowMs - thenMs) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (toLocalDateKey(thenMs) === toLocalDateKey(nowMs)) {
    return `${Math.floor(mins / 60)} h ago`;
  }
  return new Date(thenMs).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

export function toLocalDateKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getLocalMidnightMs(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Returns Monday 00:00:00.000 local time for the week offset (0 = this week, -1 = last week). */
export function getMondayMidnightMs(weekOffset = 0, refMs = Date.now()): number {
  const d = new Date(refMs);
  d.setHours(0, 0, 0, 0);
  const daysSinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday + weekOffset * 7);
  return d.getTime();
}

export function getMonthStartMs(refMs = Date.now()): number {
  const d = new Date(refMs);
  d.setHours(0, 0, 0, 0);
  d.setDate(1);
  return d.getTime();
}

export const NATIVE_FOCUS_TYPES: Array<{ type: number; label: string }> = [
  { type: 0, label: 'Study' },
  { type: 1, label: 'Work' },
  { type: 2, label: 'Exercise' },
  { type: 3, label: 'Meditation' },
  { type: 4, label: 'Creative writing' },
  { type: 5, label: 'Reading' },
  { type: 6, label: 'Programming' },
  { type: 7, label: 'Chores' },
  { type: 8, label: 'Project planning' },
  { type: 9, label: 'Art and design' },
  { type: 10, label: 'Language learning' },
  { type: 11, label: 'Music practice' },
  { type: 12, label: 'Self care' },
  { type: 13, label: 'Brainstorming' },
  { type: 14, label: 'Skill development' },
  { type: 15, label: 'Research' },
  { type: 16, label: 'Networking' },
  { type: 17, label: 'Cooking' },
  { type: 18, label: 'Sports training' },
  { type: 19, label: 'Rest and relaxation' },
  { type: 20, label: 'Other' },
];

export function getFocusTypeLabel(type: number): string {
  return NATIVE_FOCUS_TYPES.find((item) => item.type === type)?.label ?? 'Other';
}

export const PLATFORM_FEATURES: Array<{ key: PlatformFeatureKey; label: string }> = [
  { key: 'instagramReels', label: 'Instagram Reels' },
  { key: 'instagramExplore', label: 'Instagram Explore' },
  { key: 'snapchatSpotlight', label: 'Snapchat Spotlight' },
  { key: 'snapchatDiscover', label: 'Snapchat Discover' },
  { key: 'facebookReels', label: 'Facebook Reels' },
  { key: 'redditShorts', label: 'Reddit Shorts' },
  { key: 'youtubeShorts', label: 'YouTube Shorts' },
];

export function getReminderLabel(type: ReminderType): string {
  switch (type) {
    case 'none':
      return 'None';
    case 'notification':
      return 'Notification';
    case 'modalSheet':
      return 'Overlay';
    default:
      return 'Toast';
  }
}

export function buildStatisticsRows(
  usage: AppUsageSummary[],
  installedPackages: string[],
  selectedMetric: 'screen' | 'network' | 'alphabetic',
  includeAllApps: boolean
): AppUsageSummary[] {
  const uniqueInstalled = Array.from(new Set(installedPackages));
  const installedSet = new Set(uniqueInstalled);
  const usageMap = new Map(usage.map((u) => [u.packageName, u]));

  const allApps: AppUsageSummary[] = [
    ...uniqueInstalled.map(
      (pkg) =>
        usageMap.get(pkg) ?? {
          packageName: pkg,
          totalScreenTime: 0,
          totalMobileData: 0,
          totalWifiData: 0,
        }
    ),
    ...usage.filter((u) => !installedSet.has(u.packageName)),
  ];

  if (includeAllApps || selectedMetric === 'alphabetic') {
    return allApps;
  }

  const filtered =
    selectedMetric === 'network'
      ? allApps.filter((a) => a.totalMobileData + a.totalWifiData > 0)
      : allApps.filter((a) => a.totalScreenTime > 0);

  return filtered.length > 0 ? filtered : allApps;
}
