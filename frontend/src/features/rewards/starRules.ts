/**
 * Rewards (Proposal Module 7): positive reinforcement, never a competitive
 * score. 1 star per answered question (with errorless learning every
 * question ends in success) + 1 bonus star for finishing the session.
 *
 * Same rule as backend/src/services/starRules.ts. The tablet uses this for
 * the immediate on-screen stars; the server recomputes the stored total from
 * the synced answers.
 */
export const STARS_PER_ANSWER = 1;
export const SESSION_COMPLETE_BONUS = 1;

export function computeSessionStars(answered: number, completed: boolean): number {
  return answered * STARS_PER_ANSWER + (completed ? SESSION_COMPLETE_BONUS : 0);
}
