/** Students: enrol (with an animal or a photo for the picture login), assign to a teacher, deactivate / reactivate. */
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../../services/apiClient';
import { Chip, CloseButton, Field, Notice, Panel, boxClass, buttonClass, inputClass, tableClass } from '../../components/staffUi';
import { PhotoPicker } from '../content/PhotoPicker';
import { childAnimal, hasPhoto, type Animal } from '../../components/avatarChoice';
import { ChildAvatar } from '../../components/ChildAvatar';
import type { StudentSummary } from '../profile/studentTypes';
import { AnimalPicker } from './AnimalPicker';
import type { Teacher } from './TeachersPanel';

type Msg = { tone: 'ok' | 'error'; text: string } | null;
const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');

interface Props {
  students: StudentSummary[];
  teachers: Teacher[];
  onChanged(): Promise<void>;
  /** The "Enrol a student" form is open beside the list. */
  formOpen: boolean;
  onCloseForm(): void;
}

export function StudentsPanel({ students, teachers, onChanged, formOpen, onCloseForm }: Props) {
  const activeTeachers = teachers.filter((t) => t.active);
  const [name, setName] = useState('');
  const [teacherId, setTeacherId] = useState(activeTeachers[0]?.id ?? '');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [animal, setAnimal] = useState<Animal | null>(null);
  /** Why the last enrolment failed, shown beside its button. */
  const [failed, setFailed] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Msg>(null);

  const usedBy: Partial<Record<Animal, string[]>> = {};
  for (const s of students) {
    if (!s.active || hasPhoto(s.avatarUrl)) continue;
    (usedBy[childAnimal(s.id, s.avatarAnimal)] ??= []).push(s.name);
  }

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
    if (animal) form.append('avatarAnimal', animal);
    if (photo) form.append('photo', photo, 'photo.jpg');
    setBusy('enrol');
    setFailed(null);
    setNotice(null);
    try {
      const child = await api.post<{ photoSaved?: boolean }>('/admin/students', form);
      await onChanged();
      const photoNote = child.photoSaved === false ? ' The photo could not be saved, so an animal picture is used.' : '';
      setNotice({ tone: 'ok', text: `${name.trim()} is enrolled and appears on the picture login screen.${photoNote}` });
      setName('');
      setPhoto(null);
      setAnimal(null);
      setFormKey((k) => k + 1);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setFailed(errorText(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {/* The rows become cards when the whole page is narrow, not when the form opens. */}
      <div className="table-wrap">
        <div className={`grid items-start gap-4 ${formOpen ? 'xl:grid-cols-[minmax(0,1fr)_20.5rem]' : ''}`}>
          {formOpen && (
            <div className="xl:order-1">
              <Panel title="Enrol a student" description="They appear on the picture login straight away." actions={<CloseButton onClick={onCloseForm} />}>
                <form key={formKey} onSubmit={(e) => void enrol(e)} className="space-y-4">
                  <Field label="First name" hint="Shown under the picture on the login screen.">
                    <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} />
                  </Field>
                  <Field label="Teacher">
                    <select className={inputClass} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                      <option value="">Not assigned yet</option>
                      {activeTeachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <fieldset className="space-y-3">
                    <legend className="mb-2 text-sm font-semibold">Profile picture (optional)</legend>
                    <AnimalPicker
                      value={animal}
                      usedBy={usedBy}
                      onChange={(a) => {
                        setAnimal(a);
                        if (a) setPhoto(null);
                      }}
                    />
                    <PhotoPicker
                      label="Or use a photo"
                      value={photo}
                      onChange={(p) => {
                        setPhoto(p);
                        if (p) setAnimal(null);
                      }}
                      round
                    />
                    <p className="text-xs text-calm-muted">Photos need the parents' permission.</p>
                  </fieldset>
                  {failed && <Notice tone="error">{failed}</Notice>}
                  <button type="submit" className={`${buttonClass.primary} w-full`} disabled={busy === 'enrol'}>
                    {busy === 'enrol' ? 'Enrolling…' : 'Enrol student'}
                  </button>
                </form>
              </Panel>
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-3">
            <div className={`${boxClass} overflow-hidden`}>
              <div>
                <table className="stack-table w-full min-w-[35rem] text-left">
                  <thead className={tableClass.head}>
                    <tr>
                      <th className={tableClass.th}>Student</th>
                      <th className={tableClass.th}>Teacher</th>
                      <th className={tableClass.th}>Status</th>
                      <th className={tableClass.th}>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s) => (
                      <tr key={s.id} className={tableClass.row}>
                        <td className={tableClass.td}>
                          <div className="flex items-center gap-3">
                            <ChildAvatar id={s.id} avatarUrl={s.avatarUrl} animal={s.avatarAnimal} className="size-9.5" />
                            <Link to={`/teacher/students/${s.id}`} className="inline-flex min-h-11 min-w-6 items-center font-semibold text-accent-strong hover:underline">
                              {s.name}
                            </Link>
                          </div>
                        </td>
                        <td data-label="Teacher" className={tableClass.td}>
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
                                {t.active ? '' : ' (inactive)'}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td data-label="Status" className={tableClass.td}>
                          <Chip tone={s.active ? 'ok' : 'off'}>{s.active ? 'Active' : 'Inactive'}</Chip>
                        </td>
                        <td className={`${tableClass.td} text-right`}>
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
            </div>
            <p className="text-xs text-calm-muted">A deactivated student leaves the picture login. Their records are kept.</p>
          </div>
        </div>
      </div>
    </>
  );
}
