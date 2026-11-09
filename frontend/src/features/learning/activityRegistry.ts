/**
 * Activity registry: finds every plug-in AUTOMATICALLY.
 *
 * Vite's import.meta.glob loads every ./activities/<name>/index.ts at build
 * time. Adding a new activity folder is enough to register it: this file and
 * the engine never need editing (Modifiability evidence).
 */
import type { ActivityPlugin } from './activityTypes';

const modules = import.meta.glob<{ default: ActivityPlugin }>('./activities/*/index.ts', { eager: true });

const registry = new Map<string, ActivityPlugin>();
for (const [path, mod] of Object.entries(modules)) {
  const plugin = mod.default;
  if (!plugin?.id || !plugin.Component || !plugin.buildQuestions) {
    console.error(`[activities] ${path} does not default-export a valid ActivityPlugin`);
    continue;
  }
  if (registry.has(plugin.id)) console.error(`[activities] duplicate activity id "${plugin.id}" in ${path}`);
  registry.set(plugin.id, plugin);
}

export const DEFAULT_ACTIVITY_ID = 'picture-matching';

export function getActivity(id: string): ActivityPlugin | undefined {
  return registry.get(id);
}

export function listActivities(): ActivityPlugin[] {
  return [...registry.values()];
}
