import React from 'react';
import { ChevronRight, RotateCcw, Shield, Sliders, Timer, Trash2 } from 'lucide-react';
import { useDopamineDiet } from '../state/store';
import { FocusView } from './FocusView';
import { AppRestrictionsView } from './AppRestrictionsView';

export const SettingsDestination: React.FC = () => {
  const {
    settingsSubView,
    setSettingsSubView,
    permissions,
    updatePermissions,
    setTracking,
    resetAllData,
    focusSessions,
    restrictions,
    restrictionGroups,
  } = useDopamineDiet();

  if (settingsSubView === 'focus') {
    return <FocusView onBack={() => setSettingsSubView('main')} />;
  }

  if (settingsSubView === 'apps') {
    return <AppRestrictionsView onBack={() => setSettingsSubView('main')} />;
  }

  const handleNotificationToggle = async () => {
    if (!permissions.notificationsAllowed && typeof Notification !== 'undefined') {
      try {
        if (Notification.permission === 'default') {
          await Notification.requestPermission();
        }
      } catch {
        // ignore browser permission prompt issues
      }
    }
    updatePermissions({ notificationsAllowed: !permissions.notificationsAllowed });
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-[#B69AFF]">Your app</div>
        <h1 className="text-3xl font-bold tracking-tight text-[#F5F5FA]">Settings</h1>
        <p className="text-sm text-[#A7A7B5]">
          Manage focus tools, app controls, tracking permissions, and local storage.
        </p>
      </div>

      {/* Primary Wellbeing Tools */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#F5F5FA]">Wellbeing tools</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => setSettingsSubView('focus')}
            className="text-left rounded-2xl bg-[#17171F] border border-white/[0.07] hover:border-[#B69AFF]/45 p-5 flex items-center justify-between gap-4 transition-colors"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#211D2B] text-[#B69AFF] flex items-center justify-center shrink-0">
                <Timer size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="text-base font-semibold text-[#F5F5FA]">Focus sessions</div>
                <div className="text-xs text-[#A7A7B5] mt-1">
                  Configure focus profiles, live timer sessions, and reflections.
                </div>
                <div className="text-xs text-[#817B90] mt-2 font-mono-tabular">
                  {focusSessions.length} recorded sessions
                </div>
              </div>
            </div>
            <ChevronRight size={18} className="text-[#817B90] shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setSettingsSubView('apps')}
            className="text-left rounded-2xl bg-[#17171F] border border-white/[0.07] hover:border-[#B69AFF]/45 p-5 flex items-center justify-between gap-4 transition-colors"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-[#211D2B] text-[#B69AFF] flex items-center justify-center shrink-0">
                <Sliders size={20} aria-hidden="true" />
              </div>
              <div>
                <div className="text-base font-semibold text-[#F5F5FA]">App restrictions</div>
                <div className="text-xs text-[#A7A7B5] mt-1">
                  Manage restricted apps, groups, short-form rules, and blocked sites.
                </div>
                <div className="text-xs text-[#817B90] mt-2 font-mono-tabular">
                  {restrictions.length} app rules · {restrictionGroups.length} groups
                </div>
              </div>
            </div>
            <ChevronRight size={18} className="text-[#817B90] shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Tracking & Permissions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#F5F5FA]">Tracking &amp; permissions</h2>
        <div className="rounded-2xl bg-[#17171F] border border-white/[0.07] divide-y divide-white/[0.06]">
          <PermissionRow
            title="Accessibility & scroll tracking"
            subtitle="Required for Reels and Shorts event detection and counting."
            enabled={permissions.tracking === 'On'}
            statusLabel={
              permissions.tracking === 'On'
                ? 'Active'
                : permissions.tracking === 'Stalled'
                ? 'Stalled'
                : 'Off'
            }
            onToggle={() => setTracking(permissions.tracking === 'On' ? 'Off' : 'On')}
          />
          <PermissionRow
            title="Usage access"
            subtitle="Allows Screen time to read recorded app usage statistics."
            enabled={permissions.usageAccess}
            statusLabel={permissions.usageAccess ? 'Allowed' : 'Disabled'}
            onToggle={() => updatePermissions({ usageAccess: !permissions.usageAccess })}
          />
          <PermissionRow
            title="Display over other apps"
            subtitle="Allows focus enforcement and restriction reminders during sessions."
            enabled={permissions.overlayAccess}
            statusLabel={permissions.overlayAccess ? 'Allowed' : 'Disabled'}
            onToggle={() => updatePermissions({ overlayAccess: !permissions.overlayAccess })}
          />
          <PermissionRow
            title="App notifications"
            subtitle="Manage focus-session completion alerts and usage reminders."
            enabled={permissions.notificationsAllowed}
            statusLabel={permissions.notificationsAllowed ? 'Allowed' : 'Disabled'}
            onToggle={handleNotificationToggle}
          />
        </div>
      </section>

      {/* Local Data Management */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#F5F5FA]">Local data</h2>
        <div className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Shield size={18} className="text-[#B69AFF] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="text-sm font-medium text-[#F5F5FA]">
                Stored locally in browser storage
              </div>
              <p className="text-xs text-[#A7A7B5]">
                Restore the initial sample wellbeing dataset or clear everything to start from scratch.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => resetAllData('sample')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#20202A] text-xs font-medium text-[#F5F5FA] hover:bg-[#2A2A37]"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Restore sample data</span>
            </button>
            <button
              type="button"
              onClick={() => resetAllData('empty')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-[#2A2029] text-xs font-medium text-[#F27885] hover:bg-[#382632]"
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Clear all data</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

const PermissionRow: React.FC<{
  title: string;
  subtitle: string;
  enabled: boolean;
  statusLabel: string;
  onToggle: () => void;
}> = ({ title, subtitle, enabled, statusLabel, onToggle }) => (
  <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
    <div className="space-y-1 min-w-0">
      <div className="text-sm font-semibold text-[#F5F5FA]">{title}</div>
      <div className="text-xs text-[#A7A7B5]">{subtitle}</div>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
        enabled
          ? 'bg-[#211D2B] text-[#62D6A3] border border-[#62D6A3]/35'
          : 'bg-[#20202A] text-[#A7A7B5] border border-white/[0.08] hover:text-[#F5F5FA]'
      }`}
    >
      {statusLabel}
    </button>
  </div>
);
