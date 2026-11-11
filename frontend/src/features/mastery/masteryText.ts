/**
 * Wording for the Mastery Bridge suggestion on the Teacher Dashboard, e.g.
 *   "Adam has mastered 'apple': correct on the first try in 3 of the last 3 sessions."
 *   "Add 'apple' to Adam's Food & Drinks board?"
 * (Proposal Module 3.) Kept pure so the wording is easy to test and change.
 */

/** Matches MasteryEvidence in backend/src/services/masteryRule.ts. */
export interface MasteryEvidence {
  sessionIds: string[];
  answers: number;
  firstTryCorrect: number;
  accuracy: number;
  threshold: number;
}

export interface Suggestion {
  id: string;
  createdAt: string;
  student: { id: string; name: string; avatarUrl: string | null; avatarAnimal?: string | null };
  card: { id: string; key: string; label: string; imageUrl: string };
  folderName: string | null;
  evidence: MasteryEvidence;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function evidenceText(e: MasteryEvidence): string {
  const sessions = e.sessionIds.length;
  // Usually a card is asked once per session, so "3 of the last 3 sessions"
  // says it all. If it was asked more often, count answers instead.
  const detail =
    e.answers === sessions
      ? `correct on the first try in ${e.firstTryCorrect} of the last ${sessions} sessions`
      : `correct on the first try in ${e.firstTryCorrect} of ${e.answers} answers over the last ${sessions} sessions`;
  return `${detail} (${pct(e.accuracy)}, threshold ${pct(e.threshold)})`;
}

export function suggestionHeadline(s: Suggestion): string {
  return `${s.student.name} has mastered “${s.card.label}”`;
}

export function suggestionQuestion(s: Suggestion): string {
  const board = s.folderName ? `${s.folderName} board` : 'board';
  return `Add “${s.card.label}” to ${s.student.name}’s ${board}?`;
}

/** Short evidence for the rich approval card, e.g. "3 of 3 first try". */
export function shortEvidence(e: MasteryEvidence): string {
  return `${e.firstTryCorrect} of ${e.answers} first try`;
}
