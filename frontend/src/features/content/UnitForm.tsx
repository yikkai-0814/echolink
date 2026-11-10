/** New vocabulary unit (e.g. "Classroom"), which can then hold cards and be assigned to students. */
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Field, Notice, Panel, buttonClass, inputClass } from '../../components/staffUi';

export function UnitForm({ onCreated }: { onCreated(): void }) {
  const [nameEn, setNameEn] = useState('');
  const [nameMs, setNameMs] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/content/units', { nameEn: nameEn.trim(), nameMs: nameMs.trim() });
      setNotice({ tone: 'ok', text: `Unit “${nameEn.trim()}” created. Add cards to it above, then assign it on a student's page.` });
      setNameEn('');
      setNameMs('');
      onCreated();
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof ApiError ? err.message : 'Could not create the unit.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="New unit" description="A unit is a set of words practised together under Learn, e.g. Fruit.">
      <form onSubmit={(e) => void submit(e)} className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="Name (English)">
          <input className={inputClass} value={nameEn} onChange={(e) => setNameEn(e.target.value)} required maxLength={40} placeholder="e.g. Classroom" />
        </Field>
        <Field label="Name (Bahasa Melayu)">
          <input className={inputClass} value={nameMs} onChange={(e) => setNameMs(e.target.value)} maxLength={40} placeholder="e.g. Bilik darjah" />
        </Field>
        <button type="submit" className={buttonClass.primary} disabled={busy}>
          {busy ? 'Creating…' : 'Create unit'}
        </button>
      </form>
      {notice && (
        <div className="mt-4">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
    </Panel>
  );
}
