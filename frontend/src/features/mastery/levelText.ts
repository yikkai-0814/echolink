/**
 * Wording for "ready for the next level" on the Teacher Dashboard, e.g.
 *   "Siti is ready for Numbers Level 2", "13 of 15 right, last 3 sessions"
 */
export interface LevelSuggestion {
  id: string;
  createdAt: string;
  student: { id: string; name: string; avatarUrl: string | null; avatarAnimal?: string | null };
  area: 'learn' | 'numbers';
  toLevel: number;
  evidence: { sessionIds: string[]; answers: number; firstTryCorrect: number };
}

export const AREA_NAME = { learn: 'Learn', numbers: 'Numbers' };
/** Same numbers as the server (levelRule.ts). */
const SESSIONS = 3;

export const levelHeadline = (s: LevelSuggestion) => `${s.student.name} is ready for ${AREA_NAME[s.area]} Level\u00a0${s.toLevel}`; // "Level 2" stays on one line
export const levelEvidence = (s: LevelSuggestion) => `${s.evidence.firstTryCorrect} of ${s.evidence.answers} first try, last ${s.evidence.sessionIds.length} sessions`;

export const levelNotice = (s: LevelSuggestion, action: 'approve' | 'reject') =>
  action === 'approve'
    ? `${s.student.name} starts ${AREA_NAME[s.area]} at level ${s.toLevel} from the next session.`
    : `${s.student.name} stays at ${AREA_NAME[s.area]} level ${s.toLevel - 1} for now. Level ${s.toLevel} can be suggested again after ${SESSIONS} more sessions.`;
