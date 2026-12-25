/**
 * Pure rules for the Sensory Settings form (SettingsForm.tsx), with no
 * React in them so they can be unit-tested (profile.test.ts).
 */
import type { ChildSettings } from '../../services/childBundle';

/** 0..1 -> whole percent for sliders. */
export const toPercent = (fraction: number) => Math.round(fraction * 100);
export const fromPercent = (percent: number) => Math.round(percent) / 100;

/**
 * Changing one volume slider keeps the rule "volume <= maximum":
 * - lowering the maximum below the volume pulls the volume down with it
 * - raising the volume above the maximum stops at the maximum
 */
export function setVolume(s: ChildSettings, volume: number): ChildSettings {
  return { ...s, volume: Math.min(volume, s.maxVolume) };
}
export function setMaxVolume(s: ChildSettings, maxVolume: number): ChildSettings {
  return { ...s, maxVolume, volume: Math.min(s.volume, maxVolume) };
}

/** Only the fields the teacher actually changed (sent as PATCH). */
export function changedSettings(original: ChildSettings, edited: ChildSettings): Partial<ChildSettings> {
  const patch: Partial<ChildSettings> = {};
  for (const key of Object.keys(edited) as Array<keyof ChildSettings>) {
    if (edited[key] !== original[key]) (patch as Record<string, unknown>)[key] = edited[key];
  }
  return patch;
}

/** The fields of ChildSettings, in the order the server stores them (drops anything else). */
export function pickSettings(s: ChildSettings): ChildSettings {
  const { volume, maxVolume, animationsOn, matchingChoices, boardGrid, labelsOn, language, masteryThreshold } = s;
  const showWord = s.showWord ?? 'after';
  const backgroundPictures = s.backgroundPictures !== false; // default on
  return { volume, maxVolume, animationsOn, matchingChoices, showWord, boardGrid, labelsOn, backgroundPictures, language, masteryThreshold };
}
