/** Students: enrol (with a picture-login photo), assign to a teacher, deactivate / reactivate. */
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../../services/apiClient';
import { Field, Notice, Panel, buttonClass, inputClass } from '../../components/staffUi';
import { PhotoPicker } from '../content/PhotoPicker';
import { ChildAvatar } from '../../components/ChildAvatar';
import type { StudentSummary } from '../profile/studentTypes';
import type { Teacher } from './TeachersPanel';

type Msg = { tone: 'ok' | 'error'; text: string } | null;
const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');

export function StudentsPanel({ students, teachers, onChanged }: { students: StudentSummary[]; teachers: Teacher[]; onChanged(): Promise<void> }) {
  const activeTeachers = teachers.filter((t) => t.active);
  const [name, setName] = useState('');
  const [teacherId, setTeacherId] = useState(activeTeachers[0]?.id ?? '');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Msg>(null);

  async function run(key: string, action: () => Promise<unknown>, success: string) {
    setBusy(key);
    try {
      await action();
      await onChanged();
      setNotice({ tone: 'ok', text: success });
      return true;
    } catch (e) {
      setNotice({ tone: 'error', text: errorText(e) });
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function enrol(e: FormEvent) {
    e.preventDefault();
    const form = new FormData();
    form.append('name', name.trim());
    form.append('teacherId', teacherId);
    if (photo) form.append('photo', photo, 'photo.jpg');
    const ok = await run('enrol', () => api.post('/admin/students', form), `${name.trim()} is enrolled and appears on the picture login screen.`);
    if (ok) {
      setName('');
      setPhoto(null);
      setFormKey((k) => k + 1);
    }
  }

  return (
    <Panel title="Students" description="A deactivated student disappears from the picture login screen; their records are kept.">
      {notice && (
        <div className="mb-4">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
      <div className="table-wrap">
        <table className="stack-table w-full min-w-[36rem] text-left">
          <thead className="text-sm text-calm-muted">
            <tr>
              <th className="py-2 pr-3 font-medium">Student</th>
              <th className="py-2 pr-3 font-medium">Teacher</th>
              <th className="py-2 pr-3 font-medium">Status</th>
              <th className="py-2 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="border-t border-calm-line">
                <td className="py-2 pr-3">
                  <div className="flex items-center gap-3">
                    <ChildAvatar id={s.id} avatarUrl={s.avatarUrl} animal={s.avatarAnimal} className="h-10 w-10" />
                    <Link to={`/teacher/students/${s.id}`} className="inline-block min-w-6 font-medium underline-offset-4 hover:underline">
                      {s.name}
                    </Link>
                  </div>
                </td>
                <td data-label="Teacher" className="py-2 pr-3">
                  <label className="sr-only" htmlFor={`teacher-${s.id}`}>
                    Teacher for {s.name}
                  </label>
                  <select
                    id={`teacher-${s.id}`}
                    className={`${inputClass} max-w-[16rem]`}
                    value={s.teacher?.id ?? ''}
                    disabled={busy === s.id}
                    onChange={(e) => {
                      const t = teachers.find((x) => x.id === e.target.value);
                      void run(s.id, () => api.patch(`/admin/students/${s.id}`, { teacherId: e.target.value || null }), t ? `${s.name} now belongs to ${t.name}.` : `${s.name} has no teacher now.`);
                    }}
                  >
                    <option value="">Not assigned</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id} disabled={!t.active}>
                        {t.name}
                        {t.active ? '' : ' (deactivated)'}
                      </option>
                    ))}
                  </select>
                </td>
                <td data-label="Status" className="py-2 pr-3">{s.active ? 'Active' : 'Deactivated'}</td>
                <td className="py-2 text-right">
                  <button
                    type="button"
                    className={buttonClass.secondary}
                    disabled={busy === s.id}
                    onClick={() => {
                      if (s.active && !window.confirm(`Deactivate ${s.name}? They disappear from the picture login screen and their tablet is logged out.`)) return;
                      void run(s.id, () => api.patch(`/admin/students/${s.id}`, { active: !s.active }), s.active ? `${s.name} is deactivated.` : `${s.name} is active again.`);
                    }}
                  >
                    {s.active ? 'Deactivate' : 'Reactivate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form key={formKey} onSubmit={(e) => void enrol(e)} className="mt-6 space-y-4 rounded-xl bg-calm-bg p-4">
        <h3 className="font-semibold">Enrol a student</h3>
        <PhotoPicker label="Photo for picture login (optional)" value={photo} onChange={setPhoto} round />
        <div className="grid items-end gap-3 md:grid-cols-[1fr_1fr_auto]">
          <Field label="Name" hint="The first name is shown under the photo on the login screen.">
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
          </Field>
          <Field label="Teacher" hint="Settings start at the defaults; the teacher adjusts them.">
            <select className={inputClass} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
              <option value="">Not assigned yet</option>
              {activeTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </Field>
          <button type="submit" className={`${buttonClass.primary} md:mb-9`} disabled={busy === 'enrol'}>
            {busy === 'enrol' ? 'Enrolling…' : 'Enrol student'}
          </button>
        </div>
      </form>
    </Panel>
  );
}
