/** Shapes returned by GET /api/students and GET /api/students/:id. */
import type { ChildSettings } from '../../services/childBundle';

export interface StudentSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
  avatarAnimal?: string | null;
  active: boolean;
  teacher: { id: string; name: string } | null;
  starTotal: number;
  /** Words and levels waiting for the teacher. */
  pendingSuggestions: number;
}

export interface StudentDetail {
  id: string;
  name: string;
  avatarUrl: string | null;
  avatarAnimal?: string | null;
  active: boolean;
  teacher: { id: string; name: string } | null;
  settings: ChildSettings;
  units: Array<{ id: string; key: string; nameEn: string; nameMs: string }>;
  /** Level suggestions waiting on the dashboard. */
  readyFor?: Array<{ area: 'learn' | 'numbers'; toLevel: number }>;
  starTotal: number;
}
