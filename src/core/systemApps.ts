import { LaunchableApp } from '../types/models';
import { INSTALLED_APPS } from '../state/seed';

export interface SystemAppInfo extends LaunchableApp {
  iconUrl?: string;
}

const CUSTOM_ICONS_KEY = 'dopamine_diet_system_icons_v1';

export function getStoredSystemIcons(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CUSTOM_ICONS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function resolveSystemAppLabel(packageName: string): string {
  const known = INSTALLED_APPS.find((a) => a.packageName === packageName);
  if (known) return known.label;
  const tail = packageName.split('.').filter(Boolean).pop() ?? packageName;
  return tail.charAt(0).toUpperCase() + tail.slice(1);
}

/**
 * Attempts browser/Android WebView installed-related-apps detection when supported
 * and merges detected package entries with the known system package catalog.
 */
export async function detectSystemApps(): Promise<SystemAppInfo[]> {
  const storedIcons = getStoredSystemIcons();
  const baseMap = new Map<string, SystemAppInfo>(
    INSTALLED_APPS.map((app) => [
      app.packageName,
      { ...app, iconUrl: storedIcons[app.packageName] },
    ])
  );

  const nav = navigator as Navigator & {
    getInstalledRelatedApps?: () => Promise<
      Array<{ id?: string; platform?: string; url?: string; version?: string }>
    >;
  };

  if (typeof nav.getInstalledRelatedApps === 'function') {
    try {
      const related = await nav.getInstalledRelatedApps();
      for (const item of related) {
        if (!item.id) continue;
        if (!baseMap.has(item.id)) {
          baseMap.set(item.id, {
            packageName: item.id,
            label: resolveSystemAppLabel(item.id),
            category: item.platform ?? 'System',
            isImportantSystemApp: false,
            iconUrl: storedIcons[item.id],
          });
        }
      }
    } catch {
      // Browser does not permit or support related apps query in this context
    }
  }

  return Array.from(baseMap.values());
}
