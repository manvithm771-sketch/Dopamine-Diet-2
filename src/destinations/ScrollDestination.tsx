import React, { useMemo, useState } from 'react';
import {
  Activity,
  Download,
  Info,
  Play,
  Plus,
  Upload,
  X,
} from 'lucide-react';
import { useDopamineDiet } from '../state/store';
import {
  BRAIN_ROT_LABELS,
  BRAIN_ROT_STAGES,
  BRAIN_ROT_THRESHOLDS,
  getBrainRotLabel,
  getBrainRotSprite,
  getBrainRotStage,
  getReelsUntilNextStage,
  isBrainSlimy,
} from '../core/brainRot';
import {
  formatAgo,
  formatAmPm,
  formatClock,
  getMondayMidnightMs,
  toLocalDateKey,
} from '../core/format';
import { AppIcon } from '../components/AppIcon';

export const ScrollDestination: React.FC = () => {
  const {
    nowMs,
    is24h,
    setIs24h,
    todayStats,
    usageOverview,
    dailyCounts,
    lastEventAt,
    tracking,
    setTracking,
    simulateReelSwipe,
    replayCaptureJson,
    exportDebugCapture,
  } = useDopamineDiet();

  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [showStagesModal, setShowStagesModal] = useState(false);
  const [showReplayModal, setShowReplayModal] = useState(false);
  const [replayText, setReplayText] = useState('');
  const [replayStatus, setReplayStatus] = useState<string | null>(null);

  const stage = getBrainRotStage(todayStats.count);
  const untilNext = getReelsUntilNextStage(todayStats.count);
  const amPm = formatAmPm(nowMs, is24h);

  // Build Monday-to-Sunday counts for current week
  const weekDays = useMemo(() => {
    const mondayMs = getMondayMidnightMs(0, nowMs);
    const countsByDay = new Map(dailyCounts.map((d) => [d.day, d.total]));
    return Array.from({ length: 7 }, (_, offset) => {
      const date = new Date(mondayMs + offset * 86_400_000);
      const dayKey = toLocalDateKey(date.getTime());
      const label = date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3);
      return {
        label,
        dayKey,
        count: countsByDay.get(dayKey) ?? 0,
      };
    });
  }, [dailyCounts, nowMs]);

  const maxWeekCount = Math.max(1, ...weekDays.map((d) => d.count));

  const handleExport = () => {
    try {
      const { filename, content } = exportDebugCapture();
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setExportMessage(`Saved ${filename}`);
    } catch (err) {
      setExportMessage(`Export failed: ${err instanceof Error ? err.message : 'unknown error'}`);
    }
  };

  const handleReplaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = replayCaptureJson(replayText);
    if (res.error) {
      setReplayStatus(`Replay failed: ${res.error}`);
    } else {
      setReplayStatus(`Replayed capture: ${res.imported} Reel/Short events confirmed.`);
      setReplayText('');
    }
  };

  const cycleTrackingState = () => {
    if (tracking === 'On') setTracking('Off');
    else setTracking('On');
  };

  return (
    <div className="space-y-6">
      {/* Live Clock Header + Tracking Control */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F5F5FA] font-mono-tabular">
              {formatClock(nowMs, is24h)}
            </span>
            {amPm && (
              <span className="text-base font-medium text-[#A7A7B5]">{amPm}</span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-3 text-xs text-[#817B90]">
            <span>
              {lastEventAt ? `Last scroll ${formatAgo(lastEventAt, nowMs)}` : 'No scroll events yet'}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setIs24h(!is24h)}
              className="text-[#A7A7B5] hover:text-[#F5F5FA] underline-offset-4 hover:underline"
            >
              {is24h ? '24h clock' : '12h clock'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={cycleTrackingState}
          className="inline-flex items-center gap-2.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#17171F] border border-white/[0.08] text-sm font-medium text-[#F5F5FA] hover:border-white/[0.18] transition-colors whitespace-nowrap shrink-0"
        >
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${
              tracking === 'On' ? 'bg-[#75D6A0]' : 'bg-[#B69AFF]'
            }`}
          />
          <span>
            {tracking === 'On'
              ? 'Tracking active'
              : tracking === 'Stalled'
              ? 'Not running'
              : 'Tracking off'}
          </span>
        </button>
      </div>

      {/* Tracking Alert Banner when not On */}
      {tracking !== 'On' && (
        <div className="rounded-2xl bg-[#17171F] border border-[#F2C078]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[#F5F5FA]">
              {tracking === 'Off' ? 'Tracking is off' : 'Tracking stopped'}
            </h2>
            <p className="text-sm text-[#B8B3C5] max-w-2xl">
              {tracking === 'Off'
                ? 'Enable short-form scroll tracking to record Reels and Shorts events locally.'
                : 'The background detector stalled. Resume tracking to keep counting swipes.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTracking('On')}
            className="px-4 py-2 min-h-[40px] rounded-xl bg-[#B69AFF] text-[#120F1A] text-sm font-semibold hover:bg-[#C4B5FD] transition-colors whitespace-nowrap shrink-0"
          >
            Enable tracking
          </button>
        </div>
      )}

      {/* Hero Row: Today Counts + Brain Status */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Today's Platform Counters */}
        <div className="lg:col-span-6 rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#F5F5FA]">Today&apos;s short-form count</h2>
            <span className="text-xs text-[#817B90]">Detector active</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-[#09090D]/55 border border-white/[0.05] gap-2.5">
              <AppIcon packageName="com.instagram.android" size="lg" />
              <div className="text-3xl font-semibold text-[#F5F5FA] font-mono-tabular">
                {todayStats.count}
              </div>
              <div className="text-xs text-[#A7A7B5]">Instagram Reels</div>
              <button
                type="button"
                onClick={() => simulateReelSwipe('instagram')}
                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#211D2B] text-xs font-medium text-[#D3C2FF] hover:bg-[#2C2639] transition-colors whitespace-nowrap"
              >
                <Plus size={13} aria-hidden="true" />
                <span>Log Reel</span>
              </button>
            </div>

            <div className="flex flex-col items-center justify-center py-3 px-2 rounded-xl bg-[#09090D]/55 border border-white/[0.05] gap-2.5">
              <AppIcon packageName="com.google.android.youtube" size="lg" />
              <div className="text-3xl font-semibold text-[#F5F5FA] font-mono-tabular">
                {todayStats.shortsCount}
              </div>
              <div className="text-xs text-[#A7A7B5]">YouTube Shorts</div>
              <button
                type="button"
                onClick={() => simulateReelSwipe('youtube')}
                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#211D2B] text-xs font-medium text-[#D3C2FF] hover:bg-[#2C2639] transition-colors whitespace-nowrap"
              >
                <Plus size={13} aria-hidden="true" />
                <span>Log Short</span>
              </button>
            </div>
          </div>
        </div>

        {/* Brain Status Card */}
        <div className="lg:col-span-6 rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#F5F5FA]">Brain condition</h2>
            <span
              className={`text-xs font-medium ${
                isBrainSlimy(stage) ? 'text-[#75D6A0]' : 'text-[#B69AFF]'
              }`}
            >
              Stage {stage + 1} of {BRAIN_ROT_STAGES}
            </span>
          </div>

          <div className="flex items-center gap-5 py-1">
            <div className="w-24 h-20 rounded-xl bg-[#09090D]/70 border border-white/[0.06] flex items-center justify-center p-2 shrink-0">
              <img
                src={getBrainRotSprite(stage)}
                alt={`Brain condition: ${getBrainRotLabel(stage)}`}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="text-2xl font-semibold text-[#F5F5FA]">
                {getBrainRotLabel(stage)}
              </div>
              <p className="text-sm text-[#A7A7B5]">
                {untilNext !== null ? (
                  <>
                    <span className="font-mono-tabular font-semibold text-[#F5F5FA]">
                      {untilNext}
                    </span>{' '}
                    more reels until it gets worse
                  </>
                ) : (
                  "It can't get any worse"
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
            <button
              type="button"
              onClick={() => setShowStagesModal(true)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B69AFF] hover:text-[#D3C2FF] transition-colors min-h-[36px]"
            >
              <Info size={15} aria-hidden="true" />
              <span>View all 7 stages</span>
            </button>
            <button
              type="button"
              onClick={() => setShowReplayModal(true)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A7A7B5] hover:text-[#F5F5FA] transition-colors min-h-[36px]"
            >
              <Upload size={15} aria-hidden="true" />
              <span>Replay capture</span>
            </button>
          </div>
        </div>
      </div>

      {/* Weekly Bar Chart + Period Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#F5F5FA]">This week</h2>
            <span className="text-xs text-[#817B90] font-mono-tabular">
              {usageOverview.thisWeek.instagramReels + usageOverview.thisWeek.youtubeShorts} total
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end pt-2">
            {weekDays.map((day) => {
              const heightPct = day.count === 0 ? 3 : Math.max(8, (day.count / maxWeekCount) * 100);
              const isToday = day.dayKey === toLocalDateKey(nowMs);
              return (
                <div
                  key={day.dayKey}
                  className="flex flex-col items-center gap-2"
                >
                  <span className="text-xs text-[#A7A7B5] font-mono-tabular">
                    {day.count}
                  </span>
                  <div className="w-full h-32 flex items-end justify-center">
                    <div
                      className={`w-3/5 max-w-[34px] rounded-t-lg transition-all duration-200 ${
                        isToday ? 'bg-[#C4B5FD]' : 'bg-[#B69AFF]/75'
                      }`}
                      style={{ height: `${heightPct}%` }}
                      title={`${day.label}: ${day.count} items`}
                    />
                  </div>
                  <span
                    className={`text-xs ${
                      isToday ? 'text-[#F5F5FA] font-semibold' : 'text-[#817B90]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Period Panels: This Month & Total */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <PeriodCard
            title="This Month"
            instagramReels={usageOverview.thisMonth.instagramReels}
            youtubeShorts={usageOverview.thisMonth.youtubeShorts}
          />
          <PeriodCard
            title="Total"
            instagramReels={usageOverview.total.instagramReels}
            youtubeShorts={usageOverview.total.youtubeShorts}
          />
        </div>
      </div>

      {/* Footer Export & Local Storage Notice */}
      <footer className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.06]">
        <p className="text-xs text-[#817B90]">
          All activity counts are stored locally in this browser.
        </p>
        <div className="flex items-center gap-3">
          {exportMessage && (
            <span className="text-xs text-[#A7A7B5] font-mono-tabular">{exportMessage}</span>
          )}
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-medium text-[#B8B3C5] hover:text-[#F5F5FA] hover:bg-white/[0.05] transition-colors"
          >
            <Download size={14} aria-hidden="true" />
            <span>Export debug capture</span>
          </button>
        </div>
      </footer>

      {/* Brain Stages Modal */}
      {showStagesModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="brain-stages-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#1A1921] border border-white/[0.1] p-6 space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between gap-4">
              <h2 id="brain-stages-title" className="text-lg font-semibold text-[#F5F5FA]">
                Brain rot stages
              </h2>
              <button
                type="button"
                onClick={() => setShowStagesModal(false)}
                aria-label="Close modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#A7A7B5] hover:text-[#F5F5FA]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {BRAIN_ROT_LABELS.map((label, idx) => {
                const active = idx === stage;
                return (
                  <div
                    key={label}
                    className={`py-3 flex items-center gap-4 ${
                      active ? 'bg-[#211D2B]/60 -mx-3 px-3 rounded-xl' : ''
                    }`}
                  >
                    <img
                      src={getBrainRotSprite(idx)}
                      alt={label}
                      className="w-12 h-10 object-contain shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-[#F5F5FA]">
                        {label}
                        {active && (
                          <span className="ml-2 text-xs font-normal text-[#B69AFF]">
                            Current stage
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#817B90] font-mono-tabular">
                        {BRAIN_ROT_THRESHOLDS[idx]}+ reels today
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Replay Capture Modal */}
      {showReplayModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="replay-capture-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <form
            onSubmit={handleReplaySubmit}
            className="w-full max-w-lg rounded-2xl bg-[#1A1921] border border-white/[0.1] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Activity size={18} className="text-[#B69AFF]" aria-hidden="true" />
                <h2 id="replay-capture-title" className="text-lg font-semibold text-[#F5F5FA]">
                  Replay signal capture
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowReplayModal(false);
                  setReplayStatus(null);
                }}
                aria-label="Close modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#A7A7B5] hover:text-[#F5F5FA]"
              >
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-[#A7A7B5]">
              Paste exported <span className="font-mono text-xs text-[#D3C2FF]">reel-capture-v1</span>{' '}
              JSON to run it through the Detector state machine.
            </p>
            <textarea
              rows={6}
              value={replayText}
              onChange={(e) => setReplayText(e.target.value)}
              placeholder='{"format":"reel-capture-v1","entries":[...]}'
              className="w-full p-3 rounded-xl bg-[#09090D] border border-white/[0.12] text-xs font-mono text-[#F5F5FA] placeholder-[#777785] focus:outline-none focus:border-[#B69AFF]"
            />
            {replayStatus && (
              <div className="text-xs text-[#D3C2FF]">{replayStatus}</div>
            )}
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowReplayModal(false);
                  setReplayStatus(null);
                }}
                className="px-4 py-2 min-h-[40px] rounded-xl text-sm text-[#A7A7B5] hover:text-[#F5F5FA]"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={!replayText.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#B69AFF] text-[#120F1A] text-sm font-semibold hover:bg-[#C4B5FD] disabled:opacity-40"
              >
                <Play size={14} aria-hidden="true" />
                <span>Run replay</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const PeriodCard: React.FC<{
  title: string;
  instagramReels: number;
  youtubeShorts: number;
}> = ({ title, instagramReels, youtubeShorts }) => (
  <div className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-5 flex flex-col justify-between gap-4">
    <h3 className="text-base font-semibold text-[#F5F5FA]">{title}</h3>
    <div className="grid grid-cols-2 gap-3">
      <div className="flex items-center gap-3 p-3 rounded-xl bg-[#09090D]/45">
        <AppIcon packageName="com.instagram.android" size="sm" />
        <div>
          <div className="text-lg font-semibold text-[#F5F5FA] font-mono-tabular">
            {instagramReels}
          </div>
          <div className="text-xs text-[#817B90]">Reels</div>
        </div>
      </div>
      <div className="flex items-center gap-3 p-3 rounded-xl bg-[#09090D]/45">
        <AppIcon packageName="com.google.android.youtube" size="sm" />
        <div>
          <div className="text-lg font-semibold text-[#F5F5FA] font-mono-tabular">
            {youtubeShorts}
          </div>
          <div className="text-xs text-[#817B90]">Shorts</div>
        </div>
      </div>
    </div>
  </div>
);
