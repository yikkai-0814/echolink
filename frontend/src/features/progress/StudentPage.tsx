/**
 * One student in the teacher portal (/teacher/students/:id), in three tabs:
 *   Progress  - Teacher Dashboard report (Module 8)
 *   Settings  - sensory settings + learning units (Modules 5 and 6)
 *   Board     - cards on the communication board (Module 2)
 *
 * The backend only answers for the teacher's own students (ownsStudent.ts),
 * so opening another teacher's student shows "not found".
 */
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../../services/apiClient';
import { StaffLayout } from '../../components/StaffLayout';
import { StarIcon } from '../../components/icons';
import { useLibrary } from '../content/useLibrary';
import { SettingsForm } from '../profile/SettingsForm';
import { UnitAssignment } from '../profile/UnitAssignment';
import type { StudentDetail } from '../profile/studentTypes';
import { BoardEditor } from '../aac/BoardEditor';
import { ProgressReport } from './ProgressReport';

const TABS = [
  { id: 'progress', label: 'Progress' },
  { id: 'settings', label: 'Settings & units' },
  { id: 'board', label: 'Board' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export function StudentPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.some((t) => t.id === params.get('tab')) ? (params.get('tab') as Tab) : 'progress';
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { library } = useLibrary();

  const load = useCallback(() => {
    api.get<StudentDetail>(`/students/${id}`).then(setStudent, (e) =>
      setError(e instanceof ApiError && e.status === 404 ? 'This student was not found, or is not one of your students.' : (e as Error).message),
    );
  }, [id]);
  useEffect(load, [load]);

  if (error)
    return (
      <StaffLayout title="Student">
        <p className="text-calm-muted">{error}</p>
        <Link to="/teacher" className="mt-4 inline-block text-calm-accent underline">
          Back to my students
        </Link>
      </StaffLayout>
    );
  if (!student)
    return (
      <StaffLayout title="Student">
        <p className="text-calm-muted">Loading…</p>
      </StaffLayout>
    );

  return (
    <StaffLayout title={student.name}>
      <div className="-mt-3 mb-6 flex flex-wrap items-center gap-4">
        <img src={student.avatarUrl ?? ''} alt="" className="h-16 w-16 rounded-full bg-calm-bg" />
        <div className="flex-1 text-sm text-calm-muted">
          <p>Teacher: {student.teacher?.name ?? 'not assigned'}</p>
          <p>Units: {student.units.length ? student.units.map((u) => u.nameEn).join(', ') : 'none yet'}</p>
          {!student.active && <p className="font-medium text-calm-ink">This account is deactivated.</p>}
        </div>
        <p className="flex items-center gap-1 rounded-full bg-calm-butter px-3 py-1" title="Stars earned in all sessions">
          <StarIcon /> <span className="text-lg font-medium">{student.starTotal}</span>
        </p>
        <Link to="/teacher" className="text-sm text-calm-accent underline-offset-4 hover:underline">
          ← All students
        </Link>
      </div>

      <div role="tablist" aria-label="Student sections" className="mb-6 inline-flex gap-1 rounded-xl bg-calm-surface p-1 shadow-soft">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setParams({ tab: t.id }, { replace: true })}
            className={`min-h-11 rounded-lg px-4 ${tab === t.id ? 'bg-calm-accent font-semibold text-white' : 'text-calm-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'progress' && <ProgressReport studentId={student.id} studentName={student.name} />}
      {tab === 'settings' && (
        <>
          <SettingsForm key={student.id} student={student} onSaved={setStudent} />
          {library ? <UnitAssignment student={student} library={library} onSaved={setStudent} /> : null}
        </>
      )}
      {tab === 'board' && (library ? <BoardEditor studentId={student.id} studentName={student.name} library={library} /> : <p className="text-calm-muted">Loading…</p>)}
    </StaffLayout>
  );
}
