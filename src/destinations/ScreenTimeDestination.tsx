import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { useDopamineDiet } from '../state/store';
import {
  buildStatisticsRows,
  formatDataUsage,
  formatDuration,
  getLocalMidnightMs,
  getMondayMidnightMs,
} from '../core/format';
import { AppUsageSummary, DailyUsageSummary } from '../types/models';
import { AppIcon } from '../components/AppIcon';
import { AppDetailView } from '../components/AppDetailView';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MAX_GRAPH_SECONDS = 15 * 3600;

export const ScreenTimeDestination: React.FC = () => {
  const {
    systemApps,
    usageRecords,
    nowMs,
    permissions,
    updatePermissions,
  } = useDopamineDiet();

  const todayMidnightMs = getLocalMidnightMs(nowMs);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDayMs, setSelectedDayMs] = useState<number>(todayMidnightMs);
  const [selectedMetric, setSelectedMetric] = useState<'screen' | 'network' | 'alphabetic'>(
    'screen'
  );
  const [includeAllApps, setIncludeAllApps] = useState(false);
  const [selectedApp, setSelectedApp] = useState<string | null>(null);

  const weekStartMs = useMemo(
    () => getMondayMidnightMs(weekOffset, nowMs),
    [weekOffset, nowMs]
  );

  // Build 7-day Monday..Sunday summaries
  const weekDays = useMemo<DailyUsageSummary[]>(() => {
    const byDay = new Map<number, DailyUsageSummary>();
    for (const r of usageRecords) {
      if (r.dateEpochMillis >= weekStartMs && r.dateEpochMillis < weekStartMs + 7 * 86_400_000) {
        const curr = byDay.get(r.dateEpochMillis) ?? {
          dateEpochMillis: r.dateEpochMillis,
          totalScreenTime: 0,
          totalMobileData: 0,
          totalWifiData: 0,
        };
        curr.totalScreenTime += r.screenTime;
        curr.totalMobileData += r.mobileData;
        curr.totalWifiData += r.wifiData;
        byDay.set(r.dateEpochMillis, curr);
      }
    }
    return Array.from({ length: 7 }, (_, idx) => {
      const dayStart = weekStartMs + idx * 86_400_000;
      return (
        byDay.get(dayStart) ?? {
          dateEpochMillis: dayStart,
          totalScreenTime: 0,
          totalMobileData: 0,
          totalWifiData: 0,
        }
      );
    });
  }, [usageRecords, weekStartMs]);

  const todayTotalScreenTime = useMemo(
    () =>
      usageRecords
        .filter((r) => r.dateEpochMillis === todayMidnightMs)
        .reduce((sum, r) => sum + r.screenTime, 0),
    [usageRecords, todayMidnightMs]
  );

  const selectedDayUsage = useMemo<AppUsageSummary[]>(() => {
    const map = new Map<string, AppUsageSummary>();
    for (const r of usageRecords) {
      if (r.dateEpochMillis !== selectedDayMs) continue;
      const existing = map.get(r.packageName) ?? {
        packageName: r.packageName,
        totalScreenTime: 0,
        totalMobileData: 0,
        totalWifiData: 0,
      };
      existing.totalScreenTime += r.screenTime;
      existing.totalMobileData += r.mobileData;
      existing.totalWifiData += r.wifiData;
      map.set(r.packageName, existing);
    }
    return Array.from(map.values());
  }, [usageRecords, selectedDayMs]);

  const installedPackages = useMemo(
    () => systemApps.map((a) => a.packageName),
    [systemApps]
  );

  const appLabels = useMemo(
    () => new Map(systemApps.map((a) => [a.packageName, a.label])),
    [systemApps]
  );

  const sortedRows = useMemo(() => {
    const rows = buildStatisticsRows(
      selectedDayUsage,
      installedPackages,
      selectedMetric,
      includeAllApps
    );
    if (selectedMetric === 'alphabetic') {
      return [...rows].sort((a, b) =>
        (appLabels.get(a.packageName) ?? a.packageName).localeCompare(
          appLabels.get(b.packageName) ?? b.packageName
        )
      );
    }
    return [...rows].sort((a, b) => {
      const valA =
        selectedMetric === 'network'
          ? a.totalMobileData + a.totalWifiData
          : a.totalScreenTime;
      const valB =
        selectedMetric === 'network'
          ? b.totalMobileData + b.totalWifiData
          : b.totalScreenTime;
      return valB - valA;
    });
  }, [selectedDayUsage, installedPackages, selectedMetric, includeAllApps, appLabels]);

  if (!permissions.usageAccess) {
    return (
      <div className="rounded-2xl bg-[#17171F] border border-[#F2C078]/30 p-8 max-w-xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#211D2B] text-[#F2C078] flex items-center justify-center mx-auto">
          <Lock size={22} />
        </div>
        <h1 className="text-xl font-semibold text-[#F5F5FA]">Usage access required</h1>
        <p className="text-sm text-[#A7A7B5]">
          Allow Screen time to read recorded app usage and network data statistics.
        </p>
        <button
          type="button"
          onClick={() => updatePermissions({ usageAccess: true })}
          className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#B69AFF] text-[#120F1A] text-sm font-semibold hover:bg-[#C4B5FD] transition-colors"
        >
          Grant usage access
        </button>
      </div>
    );
  }

  if (selectedApp) {
    return (
      <AppDetailView
        packageName={selectedApp}
        selectedDateEpochMillis={selectedDayMs}
        backLabel="Back to Screen time"
        onBack={() => setSelectedApp(null)}
      />
    );
  }

  const handleWeekChange = (nextOffset: number) => {
    const clamped = Math.min(0, nextOffset);
    const delta = clamped - weekOffset;
    setWeekOffset(clamped);
    setSelectedDayMs((prev) => prev + delta * 7 * 86_400_000);
  };

  const selectedDayIndex = weekDays.findIndex(
    (d) => d.dateEpochMillis === selectedDayMs
  );

  const maxNetworkDay = Math.max(
    1024,
    ...weekDays.map((d) => d.totalMobileData + d.totalWifiData)
  );

  const selectedDateFormatted = new Date(selectedDayMs).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const weekLabel =
    weekOffset === 0
      ? 'This week'
      : weekOffset === -1
      ? 'Last week'
      : `${-weekOffset} weeks ago`;

  return (
    <div className="space-y-6">
      {/* Header + Week Selector + Metric Segmented Control */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#B69AFF]">Your statistics</div>
          <h1 className="text-3xl font-bold tracking-tight text-[#F5F5FA] mt-1">
            Screen time
          </h1>
          <p className="text-sm text-[#A7A7B5] mt-1">
            Today ·{' '}
            <span className="font-mono-tabular font-semibold text-[#F5F5FA]">
              {formatDuration(todayTotalScreenTime)}
            </span>
          </p>
        </div>

        {/* Segmented Metric Filter */}
        <div
          role="tablist"
          aria-label="Usage metric"
          className="inline-flex items-center p-1 rounded-xl bg-[#17171F] border border-white/[0.07] self-start"
        >
          {(
            [
              { id: 'screen', label: 'Screen time' },
              { id: 'network', label: 'Network data' },
              { id: 'alphabetic', label: 'A–Z' },
            ] as const
          ).map((tab) => {
            const active = selectedMetric === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedMetric(tab.id)}
                className={`px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#211D2B] text-[#D3C2FF]'
                    : 'text-[#A7A7B5] hover:text-[#F5F5FA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Grid: Chart + App List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Weekly Graph Card */}
        <section className="lg:col-span-6 rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleWeekChange(weekOffset - 1)}
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium text-[#A7A7B5] hover:text-[#F5F5FA] hover:bg-white/[0.05] whitespace-nowrap"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              <span>Previous week</span>
            </button>
            <span className="text-sm font-medium text-[#F5F5FA]">{weekLabel}</span>
            <button
              type="button"
              disabled={weekOffset >= 0}
              onClick={() => handleWeekChange(weekOffset + 1)}
              className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium text-[#A7A7B5] hover:text-[#F5F5FA] hover:bg-white/[0.05] disabled:opacity-35 disabled:pointer-events-none whitespace-nowrap"
            >
              <span>Next week</span>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Graph Canvas with Dashed Reference Lines */}
          <div className="flex items-stretch gap-3 pt-2">
            <div className="relative flex-1 h-56 flex items-end">
              {/* Dashed Horizontal Reference Lines */}
              <div
                aria-hidden="true"
                className="absolute inset-0 flex flex-col justify-between pointer-events-none"
              >
                {[0, 1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="w-full border-t border-dashed border-white/[0.12]"
                  />
                ))}
              </div>

              {/* 7 Day Bars */}
              <div className="relative z-10 w-full h-full grid grid-cols-7 gap-2 items-end">
                {weekDays.map((day, idx) => {
                  const rawVal =
                    selectedMetric === 'network'
                      ? day.totalMobileData + day.totalWifiData
                      : day.totalScreenTime;
                  const maxRef =
                    selectedMetric === 'network' ? maxNetworkDay : MAX_GRAPH_SECONDS;
                  const pct = Math.min(100, Math.max(0, (rawVal / maxRef) * 100));
                  const isSelected = idx === selectedDayIndex;
                  return (
                    <button
                      key={day.dateEpochMillis}
                      type="button"
                      onClick={() => setSelectedDayMs(day.dateEpochMillis)}
                      aria-label={`Select ${DAY_LABELS[idx]}: ${
                        selectedMetric === 'network'
                          ? formatDataUsage(rawVal)
                          : formatDuration(rawVal)
                      }`}
                      className="h-full flex items-end justify-center group focus-visible:outline-2 focus-visible:outline-[#B69AFF] rounded-lg"
                    >
                      <div
                        className={`w-3/5 max-w-[32px] rounded-t-full transition-all duration-200 ${
                          isSelected
                            ? 'bg-gradient-to-b from-[#B7BFFF] to-[#747DAD]'
                            : 'bg-white/[0.22] group-hover:bg-white/[0.35]'
                        }`}
                        style={{ height: `${Math.max(rawVal > 0 ? 4 : 0, pct)}%` }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Y-Axis Labels */}
            <div className="h-56 flex flex-col justify-between text-right text-[11px] font-mono-tabular text-[#817B90] shrink-0 w-10">
              {selectedMetric === 'network' ? (
                <>
                  <span>{formatDataUsage(maxNetworkDay)}</span>
                  <span>{formatDataUsage(Math.round(maxNetworkDay * 0.75))}</span>
                  <span>{formatDataUsage(Math.round(maxNetworkDay * 0.5))}</span>
                  <span>{formatDataUsage(Math.round(maxNetworkDay * 0.25))}</span>
                  <span>0 KB</span>
                </>
              ) : (
                <>
                  <span>15h</span>
                  <span>12h</span>
                  <span>8h</span>
                  <span>4h</span>
                  <span>0s</span>
                </>
              )}
            </div>
          </div>

          {/* X-Axis Day Selectors */}
          <div className="flex items-center pr-13">
            <div className="flex-1 grid grid-cols-7 gap-2">
              {weekDays.map((day, idx) => {
                const isSelected = idx === selectedDayIndex;
                return (
                  <button
                    key={day.dateEpochMillis}
                    type="button"
                    onClick={() => setSelectedDayMs(day.dateEpochMillis)}
                    className={`py-1.5 min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                      isSelected
                        ? 'text-[#F5F5FA] bg-[#211D2B]'
                        : 'text-[#817B90] hover:text-[#F5F5FA]'
                    }`}
                  >
                    {DAY_LABELS[idx]}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Most Used Apps List */}
        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-[#F5F5FA]">
              Most used apps — {selectedDateFormatted}
            </h2>
          </div>

          {sortedRows.length === 0 ? (
            <div className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 space-y-1">
              <div className="text-base font-semibold text-[#F5F5FA]">No recorded apps</div>
              <p className="text-sm text-[#A7A7B5]">
                No app usage entries exist for {selectedDateFormatted}.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortedRows.map((app) => {
                const label = appLabels.get(app.packageName) ?? app.packageName;
                const displayVal =
                  selectedMetric === 'network'
                    ? formatDataUsage(app.totalMobileData + app.totalWifiData)
                    : formatDuration(app.totalScreenTime);
                return (
                  <button
                    key={app.packageName}
                    type="button"
                    onClick={() => setSelectedApp(app.packageName)}
                    className="w-full text-left rounded-2xl bg-[#17171F] border border-white/[0.07] hover:border-[#B69AFF]/40 p-4 flex items-center gap-3.5 transition-colors min-h-[64px]"
                  >
                    <AppIcon packageName={app.packageName} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-[#F5F5FA] truncate">
                        {label}
                      </div>
                      <div className="text-xs font-mono text-[#817B90] truncate">
                        {app.packageName}
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-[#F5F5FA] font-mono-tabular shrink-0">
                      {displayVal}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {!includeAllApps && selectedMetric !== 'alphabetic' && (
            <button
              type="button"
              onClick={() => setIncludeAllApps(true)}
              className="w-full py-2.5 min-h-[42px] rounded-xl text-sm font-medium text-[#B69AFF] hover:bg-[#17171F] transition-colors"
            >
              Show all apps
            </button>
          )}
        </section>
      </div>
    </div>
  );
};
