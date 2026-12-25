/**
 * Numbers: plan the questions for one session.
 *
 * - Level 1, know the numbers 1 to 5: "Find 3" and three number cards. The
 *   right number is on the left, in the middle and on the right about equally
 *   often.
 * - Level 2, count to 5: "How many?", one to five of the same picture, and
 *   three numbers in a row (2, 3, 4), always in counting order.
 *
 * Every number from 1 to 5 is asked once in a session of five, so always
 * tapping the same place or the biggest number stays below 80%.
 */
import type { ActivityContext } from '../../activityTypes';
import { shuffle } from '../../sessionPlanner';

export const HIGHEST = 5;
export const CHOICES = 3;

/** Pictures of exactly one thing, so there is no doubt what to count. */
export const THINGS = ['apple', 'ball', 'orange', 'pear', 'milk'].map((k) => `/media/pictures/${k}.svg`);

export interface NumberQuestion {
  /** The right answer. */
  answer: number;
  /** In screen order, left to right. */
  choices: number[];
  /** Level 2: the picture shown `answer` times. Level 1: null. */
  thing: string | null;
}

const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** 1 to 5 in a random order, again and again, never the same number twice in a row. */
function answers(count: number, random: () => number): number[] {
  const out: number[] = [];
  while (out.length < count) {
    const round = shuffle(upTo(HIGHEST), random);
    if (round[0] === out[out.length - 1]) round.push(round.shift()!);
    out.push(...round);
  }
  return out.slice(0, count);
}

export function planNumbers({ level, questionCount, random }: Pick<ActivityContext, 'level' | 'questionCount' | 'random'>): NumberQuestion[] {
  const places = shuffle(Array.from({ length: questionCount }, (_, i) => i % CHOICES), random);
  const things = shuffle(THINGS, random);

  return answers(questionCount, random).map((answer, i) => {
    if (level <= 1) {
      const choices = shuffle(upTo(HIGHEST).filter((n) => n !== answer), random).slice(0, CHOICES - 1);
      choices.splice(places[i], 0, answer);
      return { answer, choices, thing: null };
    }
    // Every row of three neighbours that contains the answer is equally likely.
    const from = Math.max(1, answer - CHOICES + 1);
    const to = Math.min(answer, HIGHEST - CHOICES + 1);
    const start = from + Math.min(Math.floor(random() * (to - from + 1)), to - from);
    return { answer, choices: upTo(CHOICES).map((n) => start + n - 1), thing: things[i % things.length] };
  });
}
