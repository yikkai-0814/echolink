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
import { Segmented, buttonClass } from '../../components/staffUi';
import type { StudentSummary } from '../profile/studentTypes';
import { TeachersPanel, type Teacher } from './TeachersPanel';
import { StudentsPanel } from './StudentsPanel';

export function AdminHome() {
  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [students, setStudents] = useState<StudentSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'teachers' | 'students'>('teachers');
  const [formOpen, setFormOpen] = useState(false);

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
      {error && <p className="text-calm-muted">{error}</p>}
      {teachers && students ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Segmented
              label="Accounts"
              value={tab}
              options={[
                { value: 'teachers', label: `Teachers ${teachers.length}` },
                { value: 'students', label: `Students ${students.length}` },
              ]}
              onChange={(t) => {
                setTab(t);
                setFormOpen(false);
              }}
            />
            {!formOpen && (
              <button type="button" className={buttonClass.primary} onClick={() => setFormOpen(true)}>
                {tab === 'teachers' ? 'Add teacher' : 'Enrol student'}
              </button>
            )}
          </div>
          {tab === 'teachers' ? (
            <TeachersPanel teachers={teachers} onChanged={reload} formOpen={formOpen} onCloseForm={() => setFormOpen(false)} />
          ) : (
            <StudentsPanel students={students} teachers={teachers} onChanged={reload} formOpen={formOpen} onCloseForm={() => setFormOpen(false)} />
          )}
        </>
      ) : (
        !error && <p className="text-calm-muted">Loading…</p>
      )}
    </StaffLayout>
  );
}
