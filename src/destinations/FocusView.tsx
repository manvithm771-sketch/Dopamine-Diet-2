import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Maximize2, Play, Settings2, X } from 'lucide-react';
import { useDopamineDiet } from '../state/store';
import {
  NATIVE_FOCUS_TYPES,
  formatDuration,
  getFocusTypeLabel,
  getLocalMidnightMs,
} from '../core/format';
import { FocusProfile } from '../types/models';
import { TimerClock } from '../components/TimerClock';

const FOCUS_QUOTES = [
  'Stay with the task in front of you.',
  'Small, consistent effort builds meaningful progress.',
  'Protect this time for the work that matters.',
  'Finish this interval with intention.',
];

export const FocusView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    focusMode,
    focusProfiles,
    focusSessions,
    activeFocusSession,
    completedSessionSnapshot,
    clearCompletedSessionSnapshot,
    nowMs,
    startFocusSession,
    finishFocusSession,
    saveFocusProfile,
    saveFocusReflection,
  } = useDopamineDiet();

  const [selectedType, setSelectedType] = useState<number>(
    () => focusProfiles[0]?.sessionType ?? 0
  );
  const [editorVisible, setEditorVisible] = useState(false);
  const [fullscreenVisible, setFullscreenVisible] = useState(false);
  const [reflectionDraft, setReflectionDraft] = useState(
    activeFocusSession?.reflection ?? ''
  );

  React.useEffect(() => {
    setReflectionDraft(activeFocusSession?.reflection ?? '');
    if (activeFocusSession) {
      setFullscreenVisible(true);
    }
  }, [activeFocusSession?.id]);

  const todayMidnightMs = getLocalMidnightMs(nowMs);
  const todaysSessions = useMemo(
    () => focusSessions.filter((s) => s.startDateTimeEpochMillis >= todayMidnightMs),
    [focusSessions, todayMidnightMs]
  );

  const activeProfile = activeFocusSession
    ? focusProfiles.find((p) => p.sessionType === activeFocusSession.type)
    : null;

  const activeElapsed = activeFocusSession
    ? Math.max(0, Math.floor((nowMs - activeFocusSession.startDateTimeEpochMillis) / 1000))
    : 0;
  const activeRemaining = activeFocusSession
    ? Math.max(0, activeFocusSession.durationSecs - activeElapsed)
    : 0;
  const activeFinite = (activeFocusSession?.durationSecs ?? 0) > 0;
  const activeProgress = activeFocusSession
    ? activeFinite
      ? Math.min(1, Math.max(0, activeRemaining / activeFocusSession.durationSecs))
      : ((activeElapsed % 3600) / 3600)
    : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#B69AFF] hover:text-[#D3C2FF] min-h-[40px]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Settings</span>
        </button>
        <h1 className="text-3xl font-bold tracking-tight text-[#F5F5FA]">Focus sessions</h1>
      </div>

      {/* Streak & Today Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-5">
          <div className="text-xs font-medium text-[#A7A7B5]">Current streak</div>
          <div className="text-3xl font-bold text-[#F5F5FA] font-mono-tabular mt-2">
            {focusMode.currentStreak}
          </div>
          <div className="text-xs text-[#817B90] mt-1">days</div>
        </div>
        <div className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-5">
          <div className="text-xs font-medium text-[#A7A7B5]">Longest streak</div>
          <div className="text-3xl font-bold text-[#F5F5FA] font-mono-tabular mt-2">
            {focusMode.longestStreak}
          </div>
          <div className="text-xs text-[#817B90] mt-1">days</div>
        </div>
        <div className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-5">
          <div className="text-xs font-medium text-[#A7A7B5]">Sessions today</div>
          <div className="text-3xl font-bold text-[#F5F5FA] font-mono-tabular mt-2">
            {todaysSessions.length}
          </div>
          <div className="text-xs text-[#817B90] mt-1">completed &amp; active</div>
        </div>
      </div>

      {/* Active Session OR Profile Picker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 space-y-5">
          <h2 className="text-lg font-semibold text-[#F5F5FA]">Focus session</h2>

          {activeFocusSession ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#211D2B] border border-[#B69AFF]/30 p-5 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-base font-semibold text-[#F5F5FA]">
                    {getFocusTypeLabel(activeFocusSession.type)} · Active
                  </span>
                  <button
                    type="button"
                    onClick={() => setFullscreenVisible(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D3C2FF] hover:underline"
                  >
                    <Maximize2 size={14} aria-hidden="true" />
                    <span>Open timer view</span>
                  </button>
                </div>
                <div className="text-sm text-[#B8B3C5] font-mono-tabular">
                  {activeFinite
                    ? `Elapsed: ${formatDuration(activeElapsed)} · Remaining: ${formatDuration(
                        activeRemaining
                      )}`
                    : `Elapsed: ${formatDuration(activeElapsed)} · Open-ended session`}
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="active-reflection"
                  className="block text-xs font-medium text-[#A7A7B5]"
                >
                  Session reflection
                </label>
                <textarea
                  id="active-reflection"
                  rows={3}
                  maxLength={2000}
                  value={reflectionDraft}
                  onChange={(e) => setReflectionDraft(e.target.value.slice(0, 2000))}
                  placeholder="Write what you want to complete or reflect on..."
                  className="w-full p-3 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm text-[#F5F5FA] placeholder-[#777785] focus:outline-none focus:border-[#B69AFF]"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => saveFocusReflection(reflectionDraft)}
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-[#20202A] text-sm font-medium text-[#F5F5FA] hover:bg-[#2A2A37]"
                  >
                    Save reflection
                  </button>
                  {!activeFinite && (
                    <button
                      type="button"
                      onClick={() => finishFocusSession(true)}
                      className="px-4 py-2 min-h-[40px] rounded-xl bg-[#62D6A3] text-[#09090D] text-sm font-semibold hover:bg-[#7CE2B5]"
                    >
                      Complete session
                    </button>
                  )}
                  {activeFinite &&
                    (!activeProfile?.enforceSession ||
                      activeElapsed >= activeFocusSession.durationSecs) && (
                      <button
                        type="button"
                        onClick={() => finishFocusSession(false)}
                        className="px-4 py-2 min-h-[40px] rounded-xl bg-[#2A2029] text-sm font-medium text-[#F27885] hover:bg-[#382632]"
                      >
                        End early
                      </button>
                    )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {focusProfiles.length === 0 ? (
                <div className="rounded-xl bg-[#09090D]/50 border border-white/[0.06] p-4 space-y-1">
                  <div className="text-sm font-semibold text-[#F5F5FA]">
                    No focus profiles configured
                  </div>
                  <p className="text-xs text-[#A7A7B5]">
                    Configure a focus profile to pick a duration, enforcement rule, and distracting apps.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="text-sm font-medium text-[#A7A7B5]">Choose profile</div>
                  {focusProfiles.map((profile) => {
                    const selected = selectedType === profile.sessionType;
                    return (
                      <button
                        key={profile.sessionType}
                        type="button"
                        onClick={() => setSelectedType(profile.sessionType)}
                        className={`w-full text-left rounded-xl p-4 border transition-colors ${
                          selected
                            ? 'bg-[#211D2B] border-[#B69AFF]/55'
                            : 'bg-[#09090D]/45 border-white/[0.07] hover:border-white/[0.16]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-[#F5F5FA]">
                            {getFocusTypeLabel(profile.sessionType)}
                          </span>
                          {selected && (
                            <span className="text-xs font-medium text-[#D3C2FF]">Selected</span>
                          )}
                        </div>
                        <div className="text-xs text-[#A7A7B5] mt-1 font-mono-tabular">
                          {profile.sessionDuration > 0
                            ? `Duration: ${formatDuration(profile.sessionDuration)}`
                            : 'Open-ended duration'}
                          {' · '}
                          Enforcement: {profile.enforceSession ? 'On' : 'Off'}
                          {' · '}
                          DND: {profile.shouldStartDnd ? 'On' : 'Off'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setEditorVisible(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#20202A] text-sm font-medium text-[#F5F5FA] hover:bg-[#2A2A37]"
                >
                  <Settings2 size={15} aria-hidden="true" />
                  <span>
                    {focusProfiles.some((p) => p.sessionType === selectedType)
                      ? 'Edit profile'
                      : 'Configure profile'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => startFocusSession(selectedType)}
                  className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#B69AFF] text-[#120F1A] text-sm font-semibold hover:bg-[#C4B5FD]"
                >
                  <Play size={15} aria-hidden="true" />
                  <span>Start focus</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Today's Sessions List */}
        <section className="lg:col-span-5 rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#F5F5FA]">Today&apos;s sessions</h2>

          {todaysSessions.length === 0 ? (
            <p className="text-sm text-[#817B90]">
              No focus sessions recorded today yet.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {todaysSessions.map((session) => {
                const statusLabel =
                  session.state === 1
                    ? 'Completed'
                    : session.state === 2
                    ? 'Ended early'
                    : 'Active';
                return (
                  <div key={session.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F5F5FA]">
                        {getFocusTypeLabel(session.type)}
                      </span>
                      <span className="text-xs font-mono-tabular text-[#817B90]">
                        {new Date(session.startDateTimeEpochMillis).toLocaleTimeString(
                          undefined,
                          { hour: '2-digit', minute: '2-digit' }
                        )}
                      </span>
                    </div>
                    <div className="text-xs text-[#A7A7B5] font-mono-tabular">
                      Duration: {formatDuration(session.durationSecs)} · {statusLabel}
                    </div>
                    {session.reflection && (
                      <p className="text-xs text-[#817B90] pt-1">{session.reflection}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Fullscreen Active Focus Timer Modal */}
      {activeFocusSession && fullscreenVisible && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Active focus timer"
          className="fixed inset-0 z-50 bg-[#09090D]/95 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-lg rounded-2xl bg-[#17171F] border border-white/[0.1] p-6 sm:p-8 space-y-6 my-auto">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#B69AFF]">Focus session</div>
                <h2 className="text-2xl font-bold text-[#F5F5FA]">
                  {getFocusTypeLabel(activeFocusSession.type)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFullscreenVisible(false)}
                className="px-3 py-1.5 min-h-[38px] rounded-xl text-sm text-[#A7A7B5] hover:text-[#F5F5FA] hover:bg-white/[0.05]"
              >
                Minimize
              </button>
            </div>

            <TimerClock progress={activeProgress} />

            <div className="text-center space-y-1">
              <div className="text-xs font-medium text-[#A7A7B5]">
                {activeFinite ? 'Time remaining' : 'Time focused'}
              </div>
              <div className="text-4xl font-bold text-[#F5F5FA] font-mono-tabular">
                {formatDuration(activeFinite ? activeRemaining : activeElapsed)}
              </div>
              <div className="text-xs text-[#817B90] font-mono-tabular">
                {activeFinite
                  ? `Elapsed: ${formatDuration(activeElapsed)} of ${formatDuration(
                      activeFocusSession.durationSecs
                    )}`
                  : `Open-ended session · elapsed ${formatDuration(activeElapsed)}`}
              </div>
            </div>

            <div className="rounded-xl bg-[#09090D]/60 border border-white/[0.06] p-4 text-sm text-[#B8B3C5] text-center">
              {
                FOCUS_QUOTES[
                  activeFinite
                    ? Math.max(
                        0,
                        Math.min(
                          FOCUS_QUOTES.length - 1,
                          Math.floor(activeProgress * FOCUS_QUOTES.length) - 1
                        )
                      )
                    : Math.floor(activeElapsed / 900) % FOCUS_QUOTES.length
                ]
              }
            </div>

            <div className="space-y-2">
              <textarea
                rows={2}
                maxLength={2000}
                value={reflectionDraft}
                onChange={(e) => setReflectionDraft(e.target.value.slice(0, 2000))}
                placeholder="Add reflection notes..."
                className="w-full p-3 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm text-[#F5F5FA] placeholder-[#777785] focus:outline-none focus:border-[#B69AFF]"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => saveFocusReflection(reflectionDraft)}
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#20202A] text-sm font-medium text-[#F5F5FA] hover:bg-[#2A2A37]"
                >
                  Save reflection
                </button>
                {!activeFinite ? (
                  <button
                    type="button"
                    onClick={() => finishFocusSession(true)}
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-[#62D6A3] text-[#09090D] text-sm font-semibold hover:bg-[#7CE2B5]"
                  >
                    Finish session
                  </button>
                ) : !activeProfile?.enforceSession ||
                  activeElapsed >= activeFocusSession.durationSecs ? (
                  <button
                    type="button"
                    onClick={() => finishFocusSession(false)}
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-[#2A2029] text-sm font-medium text-[#F27885] hover:bg-[#382632]"
                  >
                    End early
                  </button>
                ) : (
                  <span className="text-xs text-[#817B90]">
                    Enforced mode active until timer completes
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Focus Profile Editor Modal */}
      {editorVisible && !activeFocusSession && (
        <FocusProfileEditorDialog
          initial={focusProfiles.find((p) => p.sessionType === selectedType) ?? null}
          initialType={selectedType}
          profiles={focusProfiles}
          onDismiss={() => setEditorVisible(false)}
          onSave={(profile) => {
            saveFocusProfile(profile);
            setSelectedType(profile.sessionType);
            setEditorVisible(false);
          }}
        />
      )}

      {/* Focus Completion Modal */}
      {completedSessionSnapshot && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Focus completed"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#1A1921] border border-white/[0.1] p-6 space-y-4 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#62D6A3]/15 text-[#62D6A3] flex items-center justify-center mx-auto">
              <CheckCircle2 size={24} />
            </div>
            <h2 className="text-lg font-semibold text-[#F5F5FA]">Focus session completed</h2>
            <div className="text-sm text-[#A7A7B5]">
              {getFocusTypeLabel(completedSessionSnapshot.type)} ·{' '}
              <span className="font-mono-tabular text-[#F5F5FA]">
                {formatDuration(completedSessionSnapshot.durationSecs)}
              </span>
            </div>
            <button
              type="button"
              onClick={clearCompletedSessionSnapshot}
              className="w-full py-2.5 min-h-[42px] rounded-xl bg-[#B69AFF] text-[#120F1A] text-sm font-semibold hover:bg-[#C4B5FD]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const FocusProfileEditorDialog: React.FC<{
  initial: FocusProfile | null;
  initialType: number;
  profiles: FocusProfile[];
  onDismiss: () => void;
  onSave: (profile: FocusProfile) => void;
}> = ({ initial, initialType, profiles, onDismiss, onSave }) => {
  const { systemApps } = useDopamineDiet();
  const [sessionType, setSessionType] = useState<number>(
    initial?.sessionType ?? initialType
  );
  const [durationSeconds, setDurationSeconds] = useState<string>(
    String(initial?.sessionDuration ?? 1500)
  );
  const [enforceSession, setEnforceSession] = useState<boolean>(
    initial?.enforceSession ?? false
  );
  const [startDnd, setStartDnd] = useState<boolean>(
    initial?.shouldStartDnd ?? false
  );
  const [selectedApps, setSelectedApps] = useState<string[]>(
    initial?.distractingApps ?? ['com.instagram.android']
  );

  const handleTypeChange = (nextType: number) => {
    setSessionType(nextType);
    const found = profiles.find((p) => p.sessionType === nextType);
    setDurationSeconds(String(found?.sessionDuration ?? 1500));
    setEnforceSession(found?.enforceSession ?? false);
    setStartDnd(found?.shouldStartDnd ?? false);
    setSelectedApps(found?.distractingApps ?? ['com.instagram.android']);
  };

  const durationNum = Number.parseInt(durationSeconds, 10);
  const validationError = useMemo(() => {
    if (Number.isNaN(durationNum)) return 'Enter a valid duration in seconds.';
    if (durationNum < 0) return 'Duration cannot be negative.';
    if (durationNum > 31_536_000) return 'Duration cannot exceed one year.';
    if (enforceSession && durationNum === 0) {
      return 'Enforced sessions need a duration greater than zero.';
    }
    if (selectedApps.length === 0) {
      return 'Choose at least one distracting app so focus enforcement has an app list.';
    }
    return null;
  }, [durationNum, enforceSession, selectedApps.length]);

  const toggleApp = (pkg: string) => {
    setSelectedApps((prev) =>
      prev.includes(pkg) ? prev.filter((p) => p !== pkg) : [...prev, pkg]
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="focus-profile-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#1A1921] border border-white/[0.1] p-6 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h2 id="focus-profile-title" className="text-lg font-semibold text-[#F5F5FA]">
            Focus profile
          </h2>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#A7A7B5] hover:text-[#F5F5FA]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="focus-type-select" className="block text-xs font-medium text-[#A7A7B5]">
              Session type
            </label>
            <select
              id="focus-type-select"
              value={sessionType}
              onChange={(e) => handleTypeChange(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm text-[#F5F5FA] focus:outline-none focus:border-[#B69AFF]"
            >
              {NATIVE_FOCUS_TYPES.map((item) => (
                <option key={item.type} value={item.type}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="focus-dur-input" className="block text-xs font-medium text-[#A7A7B5]">
              Session duration (seconds)
            </label>
            <input
              id="focus-dur-input"
              type="number"
              min={0}
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm font-mono-tabular text-[#F5F5FA] focus:outline-none focus:border-[#B69AFF]"
            />
            <div className="text-xs text-[#777785]">
              Use 0 for an open-ended session.
            </div>
          </div>

          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[#F5F5FA]">Enforce session</div>
              <div className="text-xs text-[#817B90]">Prevent ending a timed session early.</div>
            </div>
            <input
              type="checkbox"
              checked={enforceSession}
              onChange={(e) => setEnforceSession(e.target.checked)}
              className="w-5 h-5 accent-[#B69AFF]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer">
            <div>
              <div className="text-sm font-medium text-[#F5F5FA]">Enable Do Not Disturb</div>
              <div className="text-xs text-[#817B90]">
                Silence notifications while the focus session runs.
              </div>
            </div>
            <input
              type="checkbox"
              checked={startDnd}
              onChange={(e) => setStartDnd(e.target.checked)}
              className="w-5 h-5 accent-[#B69AFF]"
            />
          </label>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[#A7A7B5]">Distracting apps</div>
            <div className="max-h-48 overflow-y-auto rounded-xl bg-[#09090D]/60 border border-white/[0.08] divide-y divide-white/[0.05]">
              {systemApps.map((app) => {
                const checked = selectedApps.includes(app.packageName);
                return (
                  <label
                    key={app.packageName}
                    className={`flex items-center gap-3 px-3.5 py-2.5 ${
                      app.isImportantSystemApp ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={app.isImportantSystemApp}
                      checked={checked}
                      onChange={() => toggleApp(app.packageName)}
                      className="w-4 h-4 accent-[#B69AFF]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm text-[#F5F5FA] truncate">{app.label}</div>
                      <div className="text-xs font-mono text-[#817B90] truncate">
                        {app.isImportantSystemApp
                          ? 'Essential system app — cannot be selected'
                          : app.packageName}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {validationError && (
            <div className="text-xs text-[#F27885]">{validationError}</div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onDismiss}
            className="px-4 py-2 min-h-[40px] rounded-xl text-sm text-[#A7A7B5] hover:text-[#F5F5FA]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={validationError !== null}
            onClick={() =>
              onSave({
                sessionType,
                sessionDuration: durationNum,
                enforceSession,
                shouldStartDnd: startDnd,
                distractingApps: [...selectedApps].sort(),
              })
            }
            className="px-4 py-2 min-h-[40px] rounded-xl bg-[#B69AFF] text-[#120F1A] text-sm font-semibold hover:bg-[#C4B5FD] disabled:opacity-40"
          >
            Save profile
          </button>
        </div>
      </div>
    </div>
  );
};
