/** Teacher accounts: list, create, reset password, deactivate / reactivate. */
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Field, Notice, Panel, buttonClass, inputClass } from '../../components/staffUi';

export interface Teacher {
  id: string;
  name: string;
  email: string;
  active: boolean;
  studentCount: number;
}

type Msg = { tone: 'ok' | 'error'; text: string } | null;
const errorText = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');

export function TeachersPanel({ teachers, onChanged }: { teachers: Teacher[]; onChanged(): Promise<void> }) {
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
    <Panel title="Teachers" description="Teachers see only the students assigned to them.">
      {notice && (
        <div className="mb-4">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
      <div className="table-wrap">
        <table className="stack-table w-full min-w-[36rem] text-left">
          <thead className="text-sm text-calm-muted">
            <tr>
              <th className="py-2 pr-3 font-medium">Name</th>
              <th className="py-2 pr-3 font-medium">Email</th>
              <th className="py-2 pr-3 text-right font-medium">Students</th>
              <th className="py-2 pr-3 font-medium">Status</th>
              <th className="py-2 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {teachers.map((t) => (
              <tr key={t.id} className="border-t border-calm-line">
                <td className="py-2 pr-3 font-medium">{t.name}</td>
                <td data-label="Email" className="py-2 pr-3 break-all text-calm-muted">{t.email}</td>
                <td data-label="Students" className="py-2 pr-3 text-right tabular-nums">{t.studentCount}</td>
                <td data-label="Status" className="py-2 pr-3">{t.active ? 'Active' : 'Deactivated'}</td>
                <td className="py-2 text-right whitespace-nowrap">
                  <button type="button" className={buttonClass.quiet} disabled={busy === t.id} onClick={() => resetPassword(t)}>
                    Reset password
                  </button>
                  <button type="button" className={buttonClass.secondary} disabled={busy === t.id} onClick={() => toggleActive(t)}>
                    {t.active ? 'Deactivate' : 'Reactivate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={(e) => void create(e)} className="mt-6 grid items-end gap-3 rounded-xl bg-calm-bg p-4 md:grid-cols-[1fr_1fr_1fr_auto]">
        <h3 className="font-semibold md:col-span-4">Add a teacher</h3>
        <Field label="Name">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder="e.g. Cikgu Farah" />
        </Field>
        <Field label="Email">
          <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="off" />
        </Field>
        <Field label="First password" hint="At least 8 characters. Share it privately.">
          <input className={inputClass} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" />
        </Field>
        <button type="submit" className={`${buttonClass.primary} md:mb-5`} disabled={busy === 'create'}>
          {busy === 'create' ? 'Adding…' : 'Add teacher'}
        </button>
      </form>
    </Panel>
  );
}
