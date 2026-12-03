import React from 'react';
import { BarChart3, Flame, Settings, Timer } from 'lucide-react';
import { AppDestination } from '../types/models';
import { useDopamineDiet } from '../state/store';
import { formatDuration } from '../core/format';

const NAV_ITEMS: Array<{
  id: AppDestination;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}> = [
  { id: 'scroll', label: 'Scroll', icon: Flame },
  { id: 'screen-time', label: 'Screen time', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const NavigationShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    destination,
    setDestination,
    setSettingsSubView,
    activeFocusSession,
    nowMs,
    toastMessage,
  } = useDopamineDiet();

  const handleNavigate = (dest: AppDestination) => {
    setDestination(dest);
    if (dest === 'settings') {
      setSettingsSubView('main');
    }
  };

  const openFocusTool = () => {
    setDestination('settings');
    setSettingsSubView('focus');
  };

  const activeRemainingLabel = React.useMemo(() => {
    if (!activeFocusSession) return null;
    const elapsed = Math.max(
      0,
      Math.floor((nowMs - activeFocusSession.startDateTimeEpochMillis) / 1000)
    );
    if (activeFocusSession.durationSecs > 0) {
      const rem = Math.max(0, activeFocusSession.durationSecs - elapsed);
      return formatDuration(rem);
    }
    return formatDuration(elapsed);
  }, [activeFocusSession, nowMs]);

  return (
    <div className="min-h-screen bg-[#09090D] text-[#F5F5FA] flex flex-col">
      {/* Desktop Top Bar (3-zone contract: Wordmark — 4 concise links — 1 primary CTA) */}
      <header className="sticky top-0 z-40 border-b border-white/[0.07] bg-[#09090D]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('scroll')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#B69AFF] rounded-lg"
          >
            <img
              src="/assets/icon.png"
              alt="Dopamine Diet icon"
              className="w-7 h-7 rounded-lg object-cover bg-[#17171F]"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <span className="text-[17px] font-semibold tracking-tight text-[#F5F5FA]">
              Dopamine Diet
            </span>
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const active = destination === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#B69AFF] rounded ${
                    active
                      ? 'text-[#F5F5FA]'
                      : 'text-[#A7A7B5] hover:text-[#F5F5FA]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#B69AFF]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={openFocusTool}
              className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-white ${
                activeFocusSession
                  ? 'bg-[#211D2B] text-[#C4B5FD] border border-[#B69AFF]/40 hover:bg-[#292336]'
                  : 'bg-[#B69AFF] text-[#120F1A] hover:bg-[#C4B5FD]'
              }`}
            >
              <Timer size={16} strokeWidth={2.2} aria-hidden="true" />
              <span className={activeFocusSession ? 'font-mono-tabular' : ''}>
                {activeFocusSession ? `Focus · ${activeRemainingLabel}` : 'Focus session'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pb-12">
        {children}
      </main>

      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#211D2B] border border-[#B69AFF]/35 text-sm font-medium text-[#F5F5FA] shadow-xl max-w-[90vw] truncate"
        >
          {toastMessage}
        </div>
      )}

      {/* Mobile Persistent Bottom Navigation Bar (<= 15% mobile viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#111117]/95 backdrop-blur-md border-t border-white/[0.08]"
      >
        <div className="grid grid-cols-3 h-16">
          {NAV_ITEMS.map((item) => {
            const active = destination === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors duration-150 ${
                  active ? 'text-[#C4A7FF]' : 'text-[#85818F] hover:text-[#F5F5FA]'
                }`}
              >
                <Icon size={20} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
