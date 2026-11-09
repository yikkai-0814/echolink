/**
 * Types and loader for the child "bundle" (GET /api/me/bundle): everything
 * one child's tablet needs, already resolved for the child's language.
 */
import { api } from './apiClient';

export interface CardData {
  id: string;
  key: string;
  label: string;
  imageUrl: string;
  folderId: string | null;
  isCore: boolean;
  coreOrder: number | null;
  wordAudioUrl: string | null;
  promptAudioUrl: string | null;
  promptText: string;
}

export interface ChildSettings {
  volume: number;
  maxVolume: number;
  animationsOn: boolean;
  matchingChoices: number;
  boardGrid: '2x2' | '2x3' | '3x3';
  labelsOn: boolean;
  language: 'en' | 'ms';
  masteryThreshold: number;
}

export interface UnitData {
  id: string;
  key: string;
  name: string;
  cards: CardData[];
}

export interface Phrase {
  text: string;
  audioUrl: string | null;
}

export interface ScriptedQuestion {
  targetKey: string;
  choiceKeys: string[];
}

export interface ChildBundle {
  student: { id: string; name: string; avatarUrl: string | null };
  settings: ChildSettings;
  units: UnitData[];
  coreCards: CardData[];
  boardCards: CardData[];
  folders: Array<{ id: string; key: string; name: string }>;
  phrases: Record<string, Phrase>;
  scriptedPlans: Array<{ id: string; unitId: string; questions: ScriptedQuestion[] }>;
}

export function fetchChildBundle(): Promise<ChildBundle> {
  return api.get<ChildBundle>('/me/bundle');
}
