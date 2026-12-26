/**
 * One student in the teacher portal (/teacher/students/:id): a profile
 * header (picture, name, teacher, units, stars), then three tabs:
 *   Progress  - levels, then the progress report (Module 8)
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
import { Chip } from '../../components/staffUi';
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
        <Link to="/teacher/students" className="font-semibold text-accent-strong hover:underline">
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
        <Link to="/teacher/students" className="inline-flex min-h-7 items-center text-calm-ink hover:underline">
          ← All students
        </Link>
      }
    >
      {/* Profile */}
      <section className="flex flex-wrap items-center gap-x-4.5 gap-y-3.5">
        <ChildAvatar id={student.id} avatarUrl={student.avatarUrl} animal={student.avatarAnimal} className="size-19" />
        <div className="min-w-0 flex-[1_1_15rem]">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[1.0625rem] font-semibold">{student.teacher ? `${student.teacher.name}'s group` : 'No teacher yet'}</h2>
            {!student.active && <Chip tone="off">Inactive</Chip>}
          </div>
          <p className="text-calm-muted">
            {[
              student.units.length ? student.units.map((u) => u.nameEn).join(', ') : 'No units yet',
              student.settings.language === 'ms' ? 'Bahasa Melayu' : 'English',
              `${student.settings.boardGrid.replace('x', ' × ')} board`,
            ].join(' · ')}
          </p>
        </div>
        <p className="flex items-center gap-2.25 rounded-xl bg-calm-butter px-4 py-2.5" title="Stars earned in all sessions">
          <StarIcon className="size-6 text-calm-star" />
          <span className="text-xl font-semibold tabular-nums">{student.starTotal}</span> stars
        </p>
      </section>

      <div role="tablist" aria-label="Student sections" className="mb-1 flex flex-wrap gap-1.5 border-b border-calm-line">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => setParams({ tab: t.id }, { replace: true })}
            className={`-mb-px min-h-11.5 border-b-3 px-4 font-semibold ${tab === t.id ? 'border-calm-accent text-accent-strong' : 'border-transparent text-calm-muted hover:text-calm-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'progress' && (
        <>
          <LevelSettings student={student} onSaved={setStudent} />
          <ProgressReport studentId={student.id} studentName={student.name} />
        </>
      )}
      {tab === 'settings' && (
        <SettingsForm key={student.id} student={student} library={library} onSaved={setStudent}>
          {library ? <UnitAssignment student={student} library={library} onSaved={setStudent} /> : null}
        </SettingsForm>
      )}
      {tab === 'board' &&
        (library ? <BoardEditor studentId={student.id} studentName={student.name} grid={student.settings.boardGrid} library={library} /> : <p className="text-calm-muted">Loading…</p>)}
    </StaffLayout>
  );
}
