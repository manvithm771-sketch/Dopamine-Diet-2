import {
  AppRestriction,
  AppUsageRecord,
  FocusModeState,
  FocusProfile,
  FocusSessionRecord,
  LaunchableApp,
  PermissionsState,
  ReelEvent,
  RestrictionGroup,
  WellbeingConfig,
} from '../types/models';
import { getLocalMidnightMs } from '../core/format';
import { ReelsContext } from '../core/detector';

export const INSTALLED_APPS: LaunchableApp[] = [
  {
    packageName: 'com.instagram.android',
    label: 'Instagram',
    category: 'Social',
    isImportantSystemApp: false,
  },
  {
    packageName: 'com.google.android.youtube',
    label: 'YouTube',
    category: 'Video',
    isImportantSystemApp: false,
  },
  {
    packageName: 'com.reddit.frontpage',
    label: 'Reddit',
    category: 'Social',
    isImportantSystemApp: false,
  },
  {
    packageName: 'com.zhiliaoapp.musically',
    label: 'TikTok',
    category: 'Video',
    isImportantSystemApp: false,
  },
  {
    packageName: 'com.snapchat.android',
    label: 'Snapchat',
    category: 'Social',
    isImportantSystemApp: false,
  },
  {
    packageName: 'com.android.chrome',
    label: 'Chrome',
    category: 'Browser',
    isImportantSystemApp: false,
  },
  {
    packageName: 'com.whatsapp',
    label: 'WhatsApp',
    category: 'Messaging',
    isImportantSystemApp: false,
  },
  {
    packageName: 'com.spotify.music',
    label: 'Spotify',
    category: 'Audio',
    isImportantSystemApp: false,
  },
  {
    packageName: 'com.Slack',
    label: 'Slack',
    category: 'Productivity',
    isImportantSystemApp: false,
  },
  {
    packageName: 'com.android.settings',
    label: 'Settings',
    category: 'System',
    isImportantSystemApp: true,
  },
  {
    packageName: 'com.android.dialer',
    label: 'Phone',
    category: 'System',
    isImportantSystemApp: true,
  },
  {
    packageName: 'com.dopaminediet',
    label: 'Dopamine Diet',
    category: 'System',
    isImportantSystemApp: true,
  },
];

export function createSeedData(now = Date.now()) {
  const todayMidnight = getLocalMidnightMs(now);
  const dayMs = 86_400_000;

  // Seed 7 days of realistic reel events ending today
  const reelEvents: ReelEvent[] = [];
  let nextId = 1;
  const igDaily = [18, 32, 14, 27, 41, 22, 14];
  const ytDaily = [9, 11, 6, 15, 19, 8, 5];

  for (let offset = 6; offset >= 0; offset--) {
    const dayBase = todayMidnight - offset * dayMs + 10 * 3600_000;
    const idx = 6 - offset;
    for (let i = 0; i < igDaily[idx]; i++) {
      reelEvents.push({
        id: nextId++,
        sessionId: dayBase + 1,
        key: i,
        wallClock: dayBase + i * 95_000,
        strategyId: ReelsContext.INSTAGRAM_STRATEGY_ID,
      });
    }
    for (let j = 0; j < ytDaily[idx]; j++) {
      reelEvents.push({
        id: nextId++,
        sessionId: dayBase + 2,
        key: j + 1,
        wallClock: dayBase + 3600_000 + j * 110_000,
        strategyId: ReelsContext.YOUTUBE_STRATEGY_ID,
      });
    }
  }

  // Seed 10 days of screen time & network usage
  const usageRecords: AppUsageRecord[] = [];
  const baseProfile: Array<{
    pkg: string;
    sec: number;
    mobileKb: number;
    wifiKb: number;
  }> = [
    { pkg: 'com.instagram.android', sec: 4320, mobileKb: 245_000, wifiKb: 680_000 },
    { pkg: 'com.google.android.youtube', sec: 5100, mobileKb: 310_000, wifiKb: 1_250_000 },
    { pkg: 'com.android.chrome', sec: 2840, mobileKb: 82_000, wifiKb: 210_000 },
    { pkg: 'com.reddit.frontpage', sec: 1920, mobileKb: 64_000, wifiKb: 140_000 },
    { pkg: 'com.whatsapp', sec: 1540, mobileKb: 38_000, wifiKb: 95_000 },
    { pkg: 'com.spotify.music', sec: 3600, mobileKb: 92_000, wifiKb: 185_000 },
    { pkg: 'com.Slack', sec: 2400, mobileKb: 28_000, wifiKb: 72_000 },
  ];

  const dayMultipliers = [0.85, 1.15, 0.92, 1.05, 1.28, 0.78, 1.0, 0.95, 1.12, 0.88];
  for (let offset = 9; offset >= 0; offset--) {
    const dayDate = todayMidnight - offset * dayMs;
    const mult = dayMultipliers[offset % dayMultipliers.length];
    baseProfile.forEach((app, index) => {
      const variance = ((offset + index) % 3) * 0.1 + 0.9;
      usageRecords.push({
        packageName: app.pkg,
        dateEpochMillis: dayDate,
        screenTime: Math.round(app.sec * mult * variance),
        mobileData: Math.round(app.mobileKb * mult * variance),
        wifiData: Math.round(app.wifiKb * mult * variance),
      });
    });
  }

  const restrictions: AppRestriction[] = [
    {
      appPackage: 'com.instagram.android',
      timerSec: 2700,
      launchLimit: 12,
      associatedGroupId: 1,
      reminderType: 'modalSheet',
    },
    {
      appPackage: 'com.reddit.frontpage',
      timerSec: 1800,
      launchLimit: 8,
      associatedGroupId: 1,
      reminderType: 'toast',
    },
    {
      appPackage: 'com.google.android.youtube',
      timerSec: 3600,
      launchLimit: 10,
      associatedGroupId: null,
      reminderType: 'notification',
    },
  ];

  const restrictionGroups: RestrictionGroup[] = [
    {
      id: 1,
      groupName: 'Social Feeds',
      timerSec: 3600,
      distractingApps: ['com.instagram.android', 'com.reddit.frontpage'],
    },
  ];

  const wellbeing: WellbeingConfig = {
    allowedShortsTimeSec: 1800,
    blockedFeatures: ['instagramReels', 'youtubeShorts', 'redditShorts'],
    blockNsfwSites: true,
    blockedWebsites: ['tiktok.com', 'reels.instagram.com'],
    nsfwWebsites: [],
  };

  const focusProfiles: FocusProfile[] = [
    {
      sessionType: 0,
      sessionDuration: 1500, // 25 min Study
      enforceSession: true,
      shouldStartDnd: true,
      distractingApps: ['com.instagram.android', 'com.google.android.youtube', 'com.reddit.frontpage'],
    },
    {
      sessionType: 1,
      sessionDuration: 2700, // 45 min Work
      enforceSession: false,
      shouldStartDnd: true,
      distractingApps: ['com.instagram.android', 'com.zhiliaoapp.musically'],
    },
    {
      sessionType: 5,
      sessionDuration: 0, // Open-ended Reading
      enforceSession: false,
      shouldStartDnd: false,
      distractingApps: ['com.instagram.android', 'com.snapchat.android'],
    },
  ];

  const focusMode: FocusModeState = {
    sessionType: 0,
    longestStreak: 5,
    currentStreak: 3,
    lastTimeStreakUpdatedEpochMillis: todayMidnight - dayMs,
  };

  const focusSessions: FocusSessionRecord[] = [
    {
      id: 1,
      type: 1,
      state: 1,
      startDateTimeEpochMillis: todayMidnight + 9 * 3600_000,
      durationSecs: 2700,
      reflection: 'Finished architecture notes without checking feeds.',
    },
  ];

  const permissions: PermissionsState = {
    tracking: 'On',
    usageAccess: true,
    overlayAccess: true,
    notificationsAllowed: true,
    batteryOptimizationIgnored: true,
  };

  return {
    reelEvents,
    usageRecords,
    restrictions,
    restrictionGroups,
    wellbeing,
    focusProfiles,
    focusMode,
    focusSessions,
    permissions,
  };
}
