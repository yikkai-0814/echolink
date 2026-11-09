/**
 * Teacher Dashboard: list of the teacher's own students (an admin sees all).
 * The backend does the filtering; this screen just shows what it is given.
 * Per-student progress, settings and the approval queue arrive in phases (c) and (d).
 */
import { useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { StaffLayout } from '../../components/StaffLayout';
import { StarIcon } from '../../components/icons';

export interface StudentSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
  active: boolean;
  teacher: { id: string; name: string } | null;
  starTotal: number;
  pendingSuggestions: number;
}

export function TeacherDashboard() {
  const [students, setStudents] = useState<StudentSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<StudentSummary[]>('/students').then(setStudents).catch((e) => setError(e.message));
  }, []);

  return (
    <StaffLayout title="Students">
      {error && <p className="text-calm-muted">{error}</p>}
      {students && students.length === 0 && <p className="text-calm-muted">No students are assigned to you yet.</p>}
      <ul className="grid gap-4 sm:grid-cols-2">
        {students?.map((s) => (
          <li key={s.id} className="flex items-center gap-4 rounded-tile bg-calm-surface p-4 shadow-soft">
            <img src={s.avatarUrl ?? ''} alt="" className="h-16 w-16 rounded-full" />
            <div className="flex-1">
              <p className="text-lg font-medium">{s.name}</p>
              <p className="text-sm text-calm-muted">Teacher: {s.teacher?.name ?? 'not assigned'}</p>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-calm-butter px-3 py-1 text-calm-star" title="Stars earned in all sessions">
              <StarIcon />
              <span className="text-lg font-medium text-calm-ink">{s.starTotal}</span>
            </div>
          </li>
        ))}
      </ul>
    </StaffLayout>
  );
}
