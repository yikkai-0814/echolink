/**
 * Rewards module (Proposal Module 7): how many stars a session earns.
 *
 * Stars are positive reinforcement, not a competitive score:
 * - 1 star for every question answered. With errorless learning every
 *   question ends in success, so hints never cost a star.
 * - 1 bonus star for finishing the whole session.
 * Stars are never taken away.
 *
 * The frontend shows the same numbers (frontend/src/features/rewards/starRules.ts),
 * but the server recomputes them from the uploaded attempts during sync, so the
 * total on the teacher dashboard can't be inflated by the client.
 */
export const STARS_PER_ANSWER = 1;
export const SESSION_COMPLETE_BONUS = 1;

/**
 * @param answered  questions answered in the session
 * @param completed true when the child reached the "All done" screen
 */
export function computeSessionStars(answered: number, completed: boolean): number {
  return answered * STARS_PER_ANSWER + (completed ? SESSION_COMPLETE_BONUS : 0);
}
