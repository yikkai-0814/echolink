/**
 * Roles used for Role-Based Access Control (Proposal Section 2, Security & Privacy).
 * The role is stored on the User row and copied into the JWT as a claim.
 */
export const ROLES = ['ADMIN', 'TEACHER', 'CHILD'] as const;
export type Role = (typeof ROLES)[number];

/** What `authenticate` attaches to every request (req.user). */
export interface AuthUser {
  id: string;
  role: Role;
  name: string;
}

/** Claims inside the JWT. `sub` is the user id. */
export interface TokenClaims {
  sub: string;
  role: Role;
  name: string;
}
