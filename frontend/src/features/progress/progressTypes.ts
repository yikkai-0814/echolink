/** Shape of GET /api/students/:id/progress (built by backend/src/services/progressReport.ts). */

export interface WordProgress {
  cardId: string;
  label: string;
  imageUrl: string | null;
  unitName: string;
  answers: number;
  firstTryCorrect: number;
  accuracy: number | null;
  hinted: number;
  strongHints: number;
  medianResponseMs: number | null;
  lastPractisedAt: string;
  onBoard: boolean;
  pendingSuggestion: boolean;
}

export interface ProgressReport {
  days: number | null;
  masteryThreshold: number;
  summary: {
    sessions: number;
    completedSessions: number;
    answers: number;
    firstTryCorrect: number;
    accuracy: number | null;
    hinted: number;
    medianResponseMs: number | null;
    stars: number;
    sentences: number;
    multiWordSentences: number;
  };
  words: WordProgress[];
  units: Array<{ unitId: string; name: string; answers: number; firstTryCorrect: number; accuracy: number | null; hinted: number; medianResponseMs: number | null }>;
  sessions: Array<{
    id: string;
    startedAt: string;
    unitName: string;
    activityId: string;
    questionCount: number;
    answered: number;
    firstTryCorrect: number;
    stars: number;
    completed: boolean;
  }>;
  aac: {
    topCards: Array<{ cardId: string; label: string; imageUrl: string | null; count: number }>;
    sentences: Array<{ id: string; createdAt: string; text: string; words: number }>;
  };
}
