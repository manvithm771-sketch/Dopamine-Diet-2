import React, { useMemo, useState } from 'react';
import { ArrowLeft, Plus, Search, Trash2, X } from 'lucide-react';
import { useDopamineDiet } from '../state/store';
import { PLATFORM_FEATURES, formatDuration, getLocalMidnightMs } from '../core/format';
import { PlatformFeatureKey, RestrictionGroup, WellbeingConfig } from '../types/models';
import { AppIcon } from '../components/AppIcon';
import { AppDetailView } from '../components/AppDetailView';

export const AppRestrictionsView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const {
    systemApps,
    restrictions,
    restrictionGroups,
    wellbeing,
    nowMs,
    saveRestrictionGroup,
    deleteRestrictionGroup,
    saveWellbeing,
  } = useDopamineDiet();

  const [selectedApp, setSelectedApp] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingGroup, setEditingGroup] = useState<RestrictionGroup | null>(null);
  const [groupDialogOpen, setGroupDialogOpen] = useState(false);
  const [wellbeingDialogOpen, setWellbeingDialogOpen] = useState(false);

  const restrictionsMap = useMemo(
    () => new Map(restrictions.map((r) => [r.appPackage, r])),
    [restrictions]
  );

  const appLabelsMap = useMemo(
    () => new Map(systemApps.map((a) => [a.packageName, a.label])),
    [systemApps]
  );

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return systemApps;
    return systemApps.filter(
      (a) =>
        a.label.toLowerCase().includes(q) || a.packageName.toLowerCase().includes(q)
    );
  }, [searchQuery, systemApps]);

  if (selectedApp) {
    return (
      <AppDetailView
        packageName={selectedApp}
        selectedDateEpochMillis={getLocalMidnightMs(nowMs)}
        backLabel="Back to apps"
        onBack={() => setSelectedApp(null)}
      />
    );
  }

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
        <h1 className="text-3xl font-bold tracking-tight text-[#F5F5FA]">App restrictions</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Installed Apps Column */}
        <section className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#817B90]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              maxLength={100}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search installed apps..."
              aria-label="Search installed apps"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#17171F] border border-white/[0.08] text-sm text-[#F5F5FA] placeholder-[#777785] focus:outline-none focus:border-[#B69AFF]"
            />
          </div>

          {filteredApps.length === 0 ? (
            <div className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 text-sm text-[#A7A7B5]">
              No matching apps. Try a different app name or package search.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredApps.map((app) => {
                const rule = restrictionsMap.get(app.packageName);
                const groupName = restrictionGroups.find(
                  (g) => g.id === rule?.associatedGroupId
                )?.groupName;

                return (
                  <button
                    key={app.packageName}
                    type="button"
                    onClick={() => setSelectedApp(app.packageName)}
                    className="w-full text-left rounded-2xl bg-[#17171F] border border-white/[0.07] hover:border-[#B69AFF]/40 p-4 flex items-center gap-3.5 transition-colors"
                  >
                    <AppIcon packageName={app.packageName} size="md" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-[#F5F5FA] truncate">
                        {app.label}
                      </div>
                      <div className="text-xs font-mono text-[#817B90] truncate">
                        {app.packageName}
                      </div>
                      <div className="text-xs text-[#A7A7B5] mt-1 font-mono-tabular">
                        {app.isImportantSystemApp
                          ? 'Essential system app — restrictions disabled'
                          : rule
                          ? `Daily timer: ${formatDuration(rule.timerSec)} · Launch limit: ${
                              rule.launchLimit
                            }${groupName ? ` · Group: ${groupName}` : ''}`
                          : 'No restriction saved'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Groups & Wellbeing Rules Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Restriction Groups */}
          <section className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#F5F5FA]">Restriction groups</h2>
              <button
                type="button"
                onClick={() => {
                  setEditingGroup(null);
                  setGroupDialogOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-[#211D2B] text-xs font-medium text-[#D3C2FF] hover:bg-[#2C2639]"
              >
                <Plus size={14} aria-hidden="true" />
                <span>Add group</span>
              </button>
            </div>

            {restrictionGroups.length === 0 ? (
              <p className="text-sm text-[#817B90]">
                Create a group to organize distracting apps under a shared daily timer.
              </p>
            ) : (
              <div className="space-y-3">
                {restrictionGroups.map((group) => {
                  const labels = group.distractingApps
                    .map((pkg) => appLabelsMap.get(pkg) ?? pkg)
                    .join(', ');
                  return (
                    <div
                      key={group.id}
                      className="rounded-xl bg-[#09090D]/55 border border-white/[0.06] p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#F5F5FA]">
                          {group.groupName}
                        </span>
                        <span className="text-xs font-mono-tabular text-[#B69AFF]">
                          {formatDuration(group.timerSec)}
                        </span>
                      </div>
                      <div className="text-xs text-[#A7A7B5]">Apps: {labels || 'None'}</div>
                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGroup(group);
                            setGroupDialogOpen(true);
                          }}
                          className="text-xs font-medium text-[#B69AFF] hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRestrictionGroup(group.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#F27885] hover:underline"
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Website & Wellbeing Rules */}
          <section className="rounded-2xl bg-[#17171F] border border-white/[0.07] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#F5F5FA]">
                Website and wellbeing rules
              </h2>
              <button
                type="button"
                onClick={() => setWellbeingDialogOpen(true)}
                className="px-3 py-1.5 min-h-[36px] rounded-xl bg-[#211D2B] text-xs font-medium text-[#D3C2FF] hover:bg-[#2C2639]"
              >
                Edit
              </button>
            </div>

            <div className="space-y-2 text-sm text-[#A7A7B5]">
              <div className="font-medium text-[#F5F5FA]">
                {wellbeing.blockNsfwSites
                  ? 'Adult-site blocking enabled'
                  : 'Adult-site blocking disabled'}
              </div>
              <div className="text-xs space-y-1 font-mono-tabular">
                <div>
                  Allowed short-video time: {formatDuration(wellbeing.allowedShortsTimeSec)}
                </div>
                <div>Blocked websites: {wellbeing.blockedWebsites.length}</div>
                <div>Blocked features: {wellbeing.blockedFeatures.length}</div>
                <div>Adult-site list: {wellbeing.nsfwWebsites.length}</div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/[0.06] space-y-2">
              <div className="text-xs font-medium text-[#A7A7B5]">Blocked websites</div>
              {wellbeing.blockedWebsites.length === 0 ? (
                <div className="text-xs text-[#817B90]">No blocked websites saved yet.</div>
              ) : (
                <div className="space-y-1">
                  {wellbeing.blockedWebsites.map((site) => (
                    <div
                      key={site}
                      className="text-xs font-mono text-[#F5F5FA] py-1 px-2.5 rounded-lg bg-[#09090D]/55"
                    >
                      {site}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Group Editor Modal */}
      {groupDialogOpen && (
        <GroupEditorDialog
          initialGroup={editingGroup}
          groups={restrictionGroups}
          onDismiss={() => setGroupDialogOpen(false)}
          onSave={(group) => {
            saveRestrictionGroup(group);
            setGroupDialogOpen(false);
          }}
        />
      )}

      {/* Wellbeing Rules Modal */}
      {wellbeingDialogOpen && (
        <WellbeingEditorDialog
          initial={wellbeing}
          onDismiss={() => setWellbeingDialogOpen(false)}
          onSave={(updated) => {
            saveWellbeing(updated);
            setWellbeingDialogOpen(false);
          }}
        />
      )}
    </div>
  );
};

const GroupEditorDialog: React.FC<{
  initialGroup: RestrictionGroup | null;
  groups: RestrictionGroup[];
  onDismiss: () => void;
  onSave: (group: Omit<RestrictionGroup, 'id'> & { id?: number }) => void;
}> = ({ initialGroup, groups, onDismiss, onSave }) => {
  const assignedToOtherGroups = useMemo(() => {
    const set = new Set<string>();
    for (const g of groups) {
      if (g.id !== initialGroup?.id) {
        g.distractingApps.forEach((pkg) => set.add(pkg));
      }
    }
    return set;
  }, [groups, initialGroup?.id]);

  const { systemApps } = useDopamineDiet();
  const [name, setName] = useState(initialGroup?.groupName ?? '');
  const [timer, setTimer] = useState(String(initialGroup?.timerSec ?? 1800));
  const [selectedApps, setSelectedApps] = useState<string[]>(
    initialGroup?.distractingApps ?? []
  );

  const selectableApps = systemApps.filter(
    (app) =>
      app.isImportantSystemApp ||
      !assignedToOtherGroups.has(app.packageName) ||
      selectedApps.includes(app.packageName)
  );

  const timerSeconds = Number.parseInt(timer, 10) || 0;
  const canSave = name.trim().length > 0 && timerSeconds > 0 && selectedApps.length > 0;

  const toggleApp = (pkg: string) => {
    setSelectedApps((prev) =>
      prev.includes(pkg) ? prev.filter((p) => p !== pkg) : [...prev, pkg]
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="group-editor-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#1A1921] border border-white/[0.1] p-6 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h2 id="group-editor-title" className="text-lg font-semibold text-[#F5F5FA]">
            {initialGroup ? 'Edit restriction group' : 'Create restriction group'}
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
            <label htmlFor="group-name-input" className="block text-xs font-medium text-[#A7A7B5]">
              Group name
            </label>
            <input
              id="group-name-input"
              type="text"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Social Feeds"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm text-[#F5F5FA] focus:outline-none focus:border-[#B69AFF]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="group-timer-input" className="block text-xs font-medium text-[#A7A7B5]">
              Daily timer (seconds)
            </label>
            <input
              id="group-timer-input"
              type="number"
              min={1}
              value={timer}
              onChange={(e) => setTimer(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm font-mono-tabular text-[#F5F5FA] focus:outline-none focus:border-[#B69AFF]"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[#A7A7B5]">
              Choose distracting apps ({selectedApps.length})
            </div>
            <div className="max-h-48 overflow-y-auto rounded-xl bg-[#09090D]/60 border border-white/[0.08] divide-y divide-white/[0.05]">
              {selectableApps.map((app) => (
                <label
                  key={app.packageName}
                  className={`flex items-center gap-3 px-3.5 py-2.5 ${
                    app.isImportantSystemApp ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={app.isImportantSystemApp}
                    checked={selectedApps.includes(app.packageName)}
                    onChange={() => toggleApp(app.packageName)}
                    className="w-4 h-4 accent-[#B69AFF]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-[#F5F5FA] truncate">{app.label}</div>
                    <div className="text-xs font-mono text-[#817B90] truncate">
                      {app.isImportantSystemApp
                        ? 'Essential system app — cannot be selected'
                        : app.packageName}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>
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
            disabled={!canSave}
            onClick={() =>
              onSave({
                id: initialGroup?.id,
                groupName: name.trim(),
                timerSec: timerSeconds,
                distractingApps: [...selectedApps].sort(),
              })
            }
            className="px-4 py-2 min-h-[40px] rounded-xl bg-[#B69AFF] text-[#120F1A] text-sm font-semibold hover:bg-[#C4B5FD] disabled:opacity-40"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

const WellbeingEditorDialog: React.FC<{
  initial: WellbeingConfig;
  onDismiss: () => void;
  onSave: (config: WellbeingConfig) => void;
}> = ({ initial, onDismiss, onSave }) => {
  const [blockNsfw, setBlockNsfw] = useState(initial.blockNsfwSites);
  const [shortsSeconds, setShortsSeconds] = useState(String(initial.allowedShortsTimeSec));
  const [blockedSites, setBlockedSites] = useState(initial.blockedWebsites.join(', '));
  const [adultSites, setAdultSites] = useState(initial.nsfwWebsites.join(', '));
  const [blockedFeatures, setBlockedFeatures] = useState<PlatformFeatureKey[]>(
    initial.blockedFeatures
  );

  const toggleFeature = (key: PlatformFeatureKey) => {
    setBlockedFeatures((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const parseList = (raw: string) =>
    Array.from(
      new Set(
        raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="wellbeing-editor-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#1A1921] border border-white/[0.1] p-6 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h2 id="wellbeing-editor-title" className="text-lg font-semibold text-[#F5F5FA]">
            Edit wellbeing rules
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
          <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
            <span className="text-sm font-medium text-[#F5F5FA]">Adult-site blocking</span>
            <input
              type="checkbox"
              checked={blockNsfw}
              onChange={(e) => setBlockNsfw(e.target.checked)}
              className="w-5 h-5 accent-[#B69AFF]"
            />
          </label>

          <div className="space-y-1.5">
            <label htmlFor="shorts-limit-input" className="block text-xs font-medium text-[#A7A7B5]">
              Allowed short-video time (seconds)
            </label>
            <input
              id="shorts-limit-input"
              type="number"
              min={0}
              value={shortsSeconds}
              onChange={(e) => setShortsSeconds(e.target.value.replace(/\D/g, ''))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm font-mono-tabular text-[#F5F5FA] focus:outline-none focus:border-[#B69AFF]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="blocked-sites-input" className="block text-xs font-medium text-[#A7A7B5]">
              Blocked websites (comma-separated)
            </label>
            <input
              id="blocked-sites-input"
              type="text"
              value={blockedSites}
              onChange={(e) => setBlockedSites(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm text-[#F5F5FA] focus:outline-none focus:border-[#B69AFF]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="adult-sites-input" className="block text-xs font-medium text-[#A7A7B5]">
              Adult-site list (comma-separated)
            </label>
            <input
              id="adult-sites-input"
              type="text"
              value={adultSites}
              onChange={(e) => setAdultSites(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#09090D] border border-white/[0.12] text-sm text-[#F5F5FA] focus:outline-none focus:border-[#B69AFF]"
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[#A7A7B5]">
              Short-form content to restrict
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PLATFORM_FEATURES.map((feat) => (
                <label
                  key={feat.key}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#09090D]/55 border border-white/[0.06] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={blockedFeatures.includes(feat.key)}
                    onChange={() => toggleFeature(feat.key)}
                    className="w-4 h-4 accent-[#B69AFF]"
                  />
                  <span className="text-xs text-[#F5F5FA]">{feat.label}</span>
                </label>
              ))}
            </div>
          </div>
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
            onClick={() =>
              onSave({
                allowedShortsTimeSec: Number.parseInt(shortsSeconds || '0', 10) || 0,
                blockedFeatures: [...blockedFeatures].sort(),
                blockNsfwSites: blockNsfw,
                blockedWebsites: parseList(blockedSites),
                nsfwWebsites: parseList(adultSites),
              })
            }
            className="px-4 py-2 min-h-[40px] rounded-xl bg-[#B69AFF] text-[#120F1A] text-sm font-semibold hover:bg-[#C4B5FD]"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};
