/**
 * Admin: user management (Proposal Module 4).
 *   - teacher accounts: create, reset password, deactivate / reactivate
 *   - students: enrol (with a photo for picture login), assign to a teacher,
 *     deactivate / reactivate
 * Only reachable with the ADMIN role (router guard here, requireRole on the API).
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { markRefreshed } from '../../services/staffLive';
import { StaffLayout } from '../../components/StaffLayout';
import type { StudentSummary } from '../profile/studentTypes';
import { TeachersPanel, type Teacher } from './TeachersPanel';
import { StudentsPanel } from './StudentsPanel';

export function AdminHome() {
  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [students, setStudents] = useState<StudentSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const [t, s] = await Promise.all([api.get<Teacher[]>('/admin/teachers'), api.get<StudentSummary[]>('/students')]);
      setTeachers(t);
      setStudents(s);
      markRefreshed();
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return (
    <StaffLayout title="User management" subtitle="Teacher accounts and student enrolment">
      {error && <p className="mb-4 text-calm-muted">{error}</p>}
      {teachers && students ? (
        <>
          <TeachersPanel teachers={teachers} onChanged={reload} />
          <StudentsPanel students={students} teachers={teachers} onChanged={reload} />
        </>
      ) : (
        !error && <p className="text-calm-muted">Loading…</p>
      )}
    </StaffLayout>
  );
}
