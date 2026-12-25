/**
 * One student in the teacher portal (/teacher/students/:id): a profile
 * header (picture, name, teacher, units, stars), then three tabs:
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
import { ChildAvatar } from '../../components/ChildAvatar';
import { markRefreshed } from '../../services/staffLive';
import { useLibrary } from '../content/useLibrary';
import { LevelSettings } from '../profile/LevelSettings';
import { SettingsForm } from '../profile/SettingsForm';
import { UnitAssignment } from '../profile/UnitAssignment';
import type { StudentDetail } from '../profile/studentTypes';
import { BoardEditor } from '../aac/BoardEditor';
import { ProgressReport } from './ProgressReport';

const TABS = [
  { id: 'progress', label: 'Progress' },
  { id: 'settings', label: 'Settings' },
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
    api.get<StudentDetail>(`/students/${id}`).then((s) => (setStudent(s), markRefreshed()), (e) =>
      setError(e instanceof ApiError && e.status === 404 ? 'This student was not found, or is not one of your students.' : (e as Error).message),
    );
  }, [id]);
  useEffect(load, [load]);

  if (error)
    return (
      <StaffLayout title="Student">
        <p className="text-calm-muted">{error}</p>
        <Link to="/teacher/students" className="mt-4 inline-block text-calm-accent underline">
          Back to students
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
    <StaffLayout
      title={student.name}
      subtitle={
        <Link to="/teacher/students" className="inline-block hover:underline">
          ← All students
        </Link>
      }
    >
      {/* Profile header */}
      <section className="mb-6 flex flex-wrap items-center gap-4 rounded-tile border border-calm-line bg-calm-surface p-4 shadow-soft sm:gap-5 sm:p-5">
        <ChildAvatar id={student.id} avatarUrl={student.avatarUrl} animal={student.avatarAnimal} className="h-20 w-20" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-semibold tracking-tight">{student.name}</h2>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${student.active ? 'bg-ok-soft text-ok' : 'bg-calm-bg text-calm-muted'}`}>
              {student.active ? 'Active' : 'Deactivated'}
            </span>
          </div>
          <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div className="flex gap-1">
              <dt className="text-calm-muted">Teacher</dt>
              <dd className="font-medium">{student.teacher?.name ?? 'Not assigned'}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-calm-muted">Units</dt>
              <dd className="font-medium">{student.units.length ? student.units.map((u) => u.nameEn).join(', ') : 'None yet'}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-calm-muted">Language</dt>
              <dd className="font-medium">{student.settings.language === 'ms' ? 'Bahasa Melayu' : 'English'}</dd>
            </div>
            <div className="flex gap-1">
              <dt className="text-calm-muted">Board</dt>
              <dd className="font-medium">{student.settings.boardGrid.replace('x', ' × ')}</dd>
            </div>
          </dl>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-warn-soft px-4 py-2" title="Stars earned in all sessions">
          <StarIcon className="h-6 w-6 text-calm-star" />
          <span className="text-2xl font-semibold tabular-nums">{student.starTotal}</span>
          <span className="text-sm text-calm-muted">stars</span>
        </div>
      </section>

      <div role="tablist" aria-label="Student sections" className="mb-6 flex flex-wrap gap-x-6 border-b border-calm-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setParams({ tab: t.id }, { replace: true })}
            className={`-mb-px min-h-11 border-b-2 px-1 text-sm font-medium ${
              tab === t.id ? 'border-calm-accent text-accent-strong' : 'border-transparent text-calm-muted hover:text-calm-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'progress' && <ProgressReport studentId={student.id} studentName={student.name} />}
      {tab === 'settings' && (
        <>
          <LevelSettings student={student} onSaved={setStudent} />
          <SettingsForm key={student.id} student={student} onSaved={setStudent} />
          {library ? <UnitAssignment student={student} library={library} onSaved={setStudent} /> : null}
        </>
      )}
      {tab === 'board' && (library ? <BoardEditor studentId={student.id} studentName={student.name} library={library} /> : <p className="text-calm-muted">Loading…</p>)}
    </StaffLayout>
  );
}
