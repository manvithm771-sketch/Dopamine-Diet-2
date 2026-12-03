import React, { useState } from 'react';
import { ArrowLeft, Plus, ShieldAlert } from 'lucide-react';
import { useDopamineDiet } from '../state/store';
import { formatDataUsage, formatDuration, getReminderLabel } from '../core/format';
import { ReminderType } from '../types/models';
import { AppIcon } from './AppIcon';

interface AppDetailViewProps {
  packageName: string;
  selectedDateEpochMillis: number;
  backLabel: string;
  onBack: () => void;
}

export const AppDetailView: React.FC<AppDetailViewProps> = ({
  packageName,
  selectedDateEpochMillis,
  backLabel,
  onBack,
}) => {
  const {
    systemApps,
    restrictions,
    restrictionGroups,
    usageRecords,
    saveAppRestriction,
    deleteAppRestriction,
    logAppUsage,
  } = useDopamineDiet();

  const appMeta = systemApps.find((a) => a.packageName === packageName) ?? {
    packageName,
    label: packageName,
    category: 'App',
    isImportantSystemApp: false,
  };

  const existingRule = restrictions.find((r) => r.appPackage === packageName) ?? null;
  const groupName =
    restrictionGroups.find((g) => g.id === existingRule?.associatedGroupId)?.groupName ??
    'Not assigned';

  const [timerText, setTimerText] = useState(String(existingRule?.timerSec ?? 0));
  const [launchLimitText, setLaunchLimitText] = useState(
    String(existingRule?.launchLimit ?? 0)
  );
  const [reminderType, setReminderType] = useState<ReminderType>(
    existingRule?.reminderType ?? 'toast'
  );

  const dayUsage = usageRecords.filter(
    (u) => u.packageName === packageName && u.dateEpochMillis === selectedDateEpochMillis
  );

  const timerValue = Number.parseInt(timerText || '0', 10) || 0;
  const launchLimitValue = Number.parseInt(launchLimitText || '0', 10) || 0;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveAppRestriction({
      appPackage: packageName,
      timerSec: Math.max(0, timerValue),
      launchLimit: Math.max(0, launchLimitValue),
      associatedGroupId: existingRule?.associatedGroupId ?? null,
      reminderType,
    });
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#B69AFF] hover:text-[#D3C2FF] min-h-[40px]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        <div className="flex items-center gap-4">
          <AppIcon packageName={packageName} size="lg" />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-[#F5F5FA] truncate">{appMeta.label}</h1>
            <div className="text-xs font-mono text-[#817B90] truncate">
              {packageName} · {appMeta.category}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          {appMeta.isImportantSystemApp ? (
            <div className="rounded-2xl bg-[#17171F] border border-[#F2C078]/30 p-6 flex items-start gap-4">
              <ShieldAlert size={20} className="text-[#F2C078] shrink-0 mt-0.5" />
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-[#F5F5FA]">
                  Protected system app
                </h2>
                <p className="text-sm text-[#A7A7B5]">
                  Restriction controls are disabled for the default launcher, dialer, Settings,
                  and Dopamine Diet to protect essential phone functions.
                </p>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSave}
              className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 space-y-5"
            >
              <h2 className="text-base font-semibold text-[#F5F5FA]">Restriction settings</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="daily-limit-sec"
                    className="block text-xs font-medium text-[#A7A7B5]"
                  >
                    Daily limit (seconds)
                  </label>
                  <input
                    id="daily-limit-sec"
                    type="number"
                    min={0}
                    value={timerText}
                    onChange={(e) => setTimerText(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm font-mono-tabular text-[#F5F5FA] focus:outline-none focus:border-[#B69AFF]"
                  />
                  <div className="text-xs text-[#777785] font-mono-tabular">
                    {timerValue > 0 ? formatDuration(timerValue) : 'No timer limit'}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="daily-launch-limit"
                    className="block text-xs font-medium text-[#A7A7B5]"
                  >
                    Daily launch limit
                  </label>
                  <input
                    id="daily-launch-limit"
                    type="number"
                    min={0}
                    value={launchLimitText}
                    onChange={(e) => setLaunchLimitText(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm font-mono-tabular text-[#F5F5FA] focus:outline-none focus:border-[#B69AFF]"
                  />
                  <div className="text-xs text-[#777785]">
                    {launchLimitValue > 0 ? `${launchLimitValue} launches/day` : 'Unlimited launches'}
                  </div>
                </div>
              </div>

              {timerValue > 0 && (
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#A7A7B5]">
                    Usage reminder ({getReminderLabel(reminderType)})
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['none', 'toast', 'notification', 'modalSheet'] as ReminderType[]).map(
                      (opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setReminderType(opt)}
                          className={`px-3 py-2 min-h-[38px] rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
                            reminderType === opt
                              ? 'bg-[#211D2B] border-[#B69AFF] text-[#D3C2FF]'
                              : 'bg-[#09090D]/50 border-white/[0.08] text-[#A7A7B5] hover:text-[#F5F5FA]'
                          }`}
                        >
                          {getReminderLabel(opt)}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              <div className="text-sm text-[#A7A7B5] pt-1 border-t border-white/[0.06]">
                Restriction group: <span className="text-[#F5F5FA] font-medium">{groupName}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="px-4 py-2 min-h-[40px] rounded-xl bg-[#B69AFF] text-[#120F1A] text-sm font-semibold hover:bg-[#C4B5FD] transition-colors"
                >
                  Save rule
                </button>
                {existingRule && (
                  <button
                    type="button"
                    onClick={() => deleteAppRestriction(packageName)}
                    className="px-4 py-2 min-h-[40px] rounded-xl bg-[#20202A] text-sm font-medium text-[#F27885] hover:bg-[#2A2029] transition-colors"
                  >
                    Remove rule
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#F5F5FA]">Usage for selected day</h2>
              <button
                type="button"
                onClick={() => logAppUsage(packageName, 600, 12_000, 35_000)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#211D2B] text-xs font-medium text-[#D3C2FF] hover:bg-[#2C2639]"
              >
                <Plus size={12} aria-hidden="true" />
                <span>+10m</span>
              </button>
            </div>

            {dayUsage.length === 0 ? (
              <div className="py-4 text-sm text-[#817B90]">
                No usage entries for this app were found for the selected day.
              </div>
            ) : (
              dayUsage.map((record) => (
                <div
                  key={record.dateEpochMillis}
                  className="space-y-3 pt-2 border-t border-white/[0.06]"
                >
                  <div className="text-xs text-[#817B90]">
                    {new Date(record.dateEpochMillis).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <div className="text-xs text-[#817B90]">Screen time</div>
                      <div className="text-base font-semibold text-[#F5F5FA] font-mono-tabular mt-0.5">
                        {formatDuration(record.screenTime)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#817B90]">Mobile data</div>
                      <div className="text-base font-semibold text-[#F5F5FA] font-mono-tabular mt-0.5">
                        {formatDataUsage(record.mobileData)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#817B90]">Wi-Fi data</div>
                      <div className="text-base font-semibold text-[#F5F5FA] font-mono-tabular mt-0.5">
                        {formatDataUsage(record.wifiData)}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
