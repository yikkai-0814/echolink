import { describe, expect, it } from 'vitest';
import type { ChildSettings } from '../../services/childBundle';
import { changedSettings, fromPercent, pickSettings, setMaxVolume, setVolume, toPercent } from './settingsRules';

const adam: ChildSettings = {
  volume: 0.3,
  maxVolume: 0.6,
  animationsOn: true,
  matchingChoices: 0,
  showWord: 'after',
  boardGrid: '2x2',
  labelsOn: true,
  backgroundPictures: true,
  language: 'en',
  masteryThreshold: 0.8,
};

describe('sensory settings form', () => {
  it('converts between fractions and slider percents without float noise', () => {
    expect(toPercent(0.3)).toBe(30);
    expect(fromPercent(35)).toBe(0.35);
    expect(toPercent(0.1 + 0.2)).toBe(30);
  });

  it('never lets the volume go above the maximum', () => {
    expect(setVolume(adam, 0.9).volume).toBe(0.6);
    expect(setVolume(adam, 0.5).volume).toBe(0.5);
  });

  it('lowering the maximum pulls the volume down with it; raising it leaves the volume alone', () => {
    expect(setMaxVolume(adam, 0.2)).toMatchObject({ maxVolume: 0.2, volume: 0.2 });
    expect(setMaxVolume(adam, 1)).toMatchObject({ maxVolume: 1, volume: 0.3 });
  });

  it('sends only the fields the teacher changed', () => {
    expect(changedSettings(adam, { ...adam })).toEqual({});
    expect(changedSettings(adam, { ...adam, boardGrid: '3x3', labelsOn: false })).toEqual({ boardGrid: '3x3', labelsOn: false });
  });

  it('drops fields that are not settings (the server would refuse them)', () => {
    const fromServer = { ...adam, userId: 'x', teacherId: 'y', learnLevel: 2, numbersLevel: 1 } as ChildSettings;
    expect(Object.keys(pickSettings(fromServer)).sort()).toEqual(Object.keys(adam).sort());
  });

  it('treats a stored bundle from before "Background pictures" existed as on', () => {
    const { backgroundPictures: _, ...old } = adam;
    expect(pickSettings(old as ChildSettings).backgroundPictures).toBe(true);
    expect(pickSettings({ ...adam, backgroundPictures: false }).backgroundPictures).toBe(false);
  });
});
