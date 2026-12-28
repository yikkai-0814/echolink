/**
 * THE ACTIVITY PLUG-IN CONTRACT (Modifiability & Extensibility).
 *
 * The Receptive Learning Engine (LearningEngine.tsx) knows nothing about
 * picture matching or any other specific activity. It only talks to
 * activities through this interface:
 *
 *   1. buildQuestions(ctx)   plan the questions for one session
 *   2. assetsFor(question)   which images/sounds to preload before starting
 *   3. promptFor(question)   what the replay button says
 *   4. Component             renders ONE question and reports the result
 *   5. score(results)        0..1 summary for the session
 *
 * A new activity is a new folder in ./activities/ whose index.ts default-
 * exports an ActivityPlugin. The registry finds it automatically: no existing
 * file needs to change. See docs/ADDING_AN_ACTIVITY.md.
 */
import type { ComponentType } from 'react';
import type { CardData, ChildSettings, ScriptedQuestion } from '../../services/childBundle';
import type { Clip } from '../../services/audioService';

/** Everything an activity may use to plan a session. */
export interface ActivityContext {
  /** The unit's cards, already in the child's language. */
  cards: CardData[];
  /** Cards from other units, for very different pictures at level 1. */
  otherCards: CardData[];
  /** The child's level in this area (1 = easiest). */
  level: number;
  settings: ChildSettings;
  questionCount: number;
  /** Demo only: a fixed question order (null for normal, random sessions). */
  scriptedPlan: ScriptedQuestion[] | null;
  /** Random source (injectable so planning can be tested deterministically). */
  random: () => number;
}

/** What one answered question produces. Stored and synced as an Attempt. */
export interface QuestionResult {
  /** Card ids; in Numbers "number:3". */
  targetCardId: string;
  firstSelectedCardId: string;
  /** 0 = first-try correct; 1 = after the sway hint; 2 = after fade + glow. */
  wrongTaps: number;
  responseMs: number;
}

/** Props the engine passes to an activity's Component for ONE question. */
export interface QuestionProps<Q> {
  question: Q;
  settings: ChildSettings;
  /** Play this question's prompt again (used by errorless hints). */
  playPrompt(): Promise<void>;
  /** Play a shared phrase from the voice pack, e.g. "try_again". */
  playPhrase(key: string): Promise<void>;
  /** Milliseconds since this question's prompt started (response time). */
  msSincePrompt(): number;
  /**
   * Call exactly once, as soon as the child has the right answer. The engine
   * saves it, says the word and shows the Next button.
   */
  onAnswered(result: QuestionResult): void;
  /**
   * Call when a star is earned. `from`: the tapped card, so the star can float
   * from it to the row of stars at the top (optional; without it the star is just
   * filled in).
   */
  onStar(from?: Element | null): void;
}

/** The child's language. Cards are already in it; an activity with its own words needs to know. */
type Lang = ChildSettings['language'];

export interface ActivityPlugin<Q = unknown> {
  /** Stable id, stored with every session (e.g. "picture-matching"). */
  id: string;
  name: { en: string; ms: string };
  buildQuestions(ctx: ActivityContext): Q[];
  /** Default 'learn'. 'numbers' has its own level and needs no unit. */
  area?: 'learn' | 'numbers';
  assetsFor(question: Q, lang: Lang): { images: string[]; audio: Array<string | null> };
  promptFor(question: Q, lang: Lang): Clip;
  /** Optional: said after the right answer, e.g. the word on the card. */
  answerFor?(question: Q, lang: Lang): Clip;
  Component: ComponentType<QuestionProps<Q>>;
  /**
   * Optional: this session needs the full height on a landscape screen. The
   * speaker then stands left of the question and Next right of it, for the
   * whole session, so nothing moves between questions.
   */
  needsHeight?(questions: Q[]): boolean;
  /** Session summary, 0..1 (first-try accuracy for picture matching). */
  score(results: QuestionResult[]): number;
}
