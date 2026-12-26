/** Teacher accounts: list, create, reset password, deactivate / reactivate. */
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Chip, CloseButton, Field, Notice, Panel, boxClass, buttonClass, inputClass, tableClass } from '../../components/staffUi';

export interface Teacher {
  id: string;
  name: string;
  email: string;
  active: boolean;
  studentCount: number;
}

type Msg = { tone: 'ok' | 'error'; text: string } | null;
const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');

interface Props {
  teachers: Teacher[];
  onChanged(): Promise<void>;
  /** The "Add a teacher" form is open beside the list. */
  formOpen: boolean;
  onCloseForm(): void;
}

export function TeachersPanel({ teachers, onChanged, formOpen, onCloseForm }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  async function create(e: FormEvent) {
    e.preventDefault();
    const ok = await run('create', () => api.post('/admin/teachers', { name: name.trim(), email: email.trim(), password }), `${name.trim()} can now log in with ${email.trim()}.`);
    if (ok) {
      setName('');
      setEmail('');
      setPassword('');
    }
  }

  function toggleActive(t: Teacher) {
    if (t.active) {
      const warning =
        t.studentCount > 0
          ? `${t.name} still has ${t.studentCount} student(s). They stay assigned, but nobody can see their progress until you move them to another teacher.\n\nDeactivate ${t.name}?`
          : `Deactivate ${t.name}? They will be logged out straight away.`;
      if (!window.confirm(warning)) return;
    }
    void run(t.id, () => api.patch(`/admin/teachers/${t.id}`, { active: !t.active }), t.active ? `${t.name} is deactivated.` : `${t.name} can log in again.`);
  }

  function resetPassword(t: Teacher) {
    const pw = window.prompt(`New password for ${t.name} (at least 8 characters):`);
    if (!pw) return;
    void run(t.id, () => api.patch(`/admin/teachers/${t.id}`, { password: pw }), `${t.name}'s password was changed.`);
  }

  return (
    <>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {/* The rows become cards when the whole page is narrow, not when the form opens. */}
      <div className="table-wrap">
        <div className={`grid items-start gap-4 ${formOpen ? 'xl:grid-cols-[minmax(0,1fr)_20.5rem]' : ''}`}>
          {formOpen && (
            <div className="xl:order-1">
              <Panel title="Add a teacher" description="They can log in straight away." actions={<CloseButton onClick={onCloseForm} />}>
                <form onSubmit={(e) => void create(e)} className="space-y-4">
                  <Field label="Name">
                    <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder="Cikgu Farah" />
                  </Field>
                  <Field label="Email">
                    <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="off" />
                  </Field>
                  <Field label="First password" hint="At least 8 characters. Share it privately.">
                    <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
                  </Field>
                  <button type="submit" className={`${buttonClass.primary} w-full`} disabled={busy === 'create'}>
                    {busy === 'create' ? 'Adding…' : 'Add teacher'}
                  </button>
                </form>
              </Panel>
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-3">
            <div className={`${boxClass} overflow-hidden`}>
              <div>
                <table className="stack-table w-full min-w-[36rem] text-left">
                  <thead className={tableClass.head}>
                    <tr>
                      <th className={tableClass.th}>Teacher</th>
                      <th className={tableClass.th}>Students</th>
                      <th className={tableClass.th}>Status</th>
                      <th className={tableClass.th}>
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {teachers.map((t) => (
                      <tr key={t.id} className={tableClass.row}>
                        <td className={tableClass.td}>
                          <div>
                            <p className="font-semibold">{t.name}</p>
                            <p className="text-xs break-all text-calm-muted">{t.email}</p>
                          </div>
                        </td>
                        <td data-label="Students" className={`${tableClass.td} tabular-nums`}>{t.studentCount}</td>
                        <td data-label="Status" className={tableClass.td}>
                          <Chip tone={t.active ? 'ok' : 'off'}>{t.active ? 'Active' : 'Inactive'}</Chip>
                        </td>
                        <td className={`${tableClass.td} text-right whitespace-nowrap`}>
                          <button type="button" className={buttonClass.quiet} disabled={busy === t.id} onClick={() => resetPassword(t)}>
                            Reset password
                          </button>{' '}
                          <button type="button" className={buttonClass.secondary} disabled={busy === t.id} onClick={() => toggleActive(t)}>
                            {t.active ? 'Deactivate' : 'Reactivate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="text-xs text-calm-muted">Teachers see only the students assigned to them.</p>
          </div>
        </div>
      </div>
    </>
  );
}
