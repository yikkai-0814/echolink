/**
 * The categories in Talk (board folders): each one is a tab on the child's
 * Talk page once the child has a card in it. Add one, or delete an empty one.
 */
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Field, Notice, Panel, buttonClass, inputClass } from '../../components/staffUi';
import type { Library } from './contentTypes';

export function FolderForm({ library, onChanged }: { library: Library; onChanged(): void }) {
  const [nameEn, setNameEn] = useState('');
  const [nameMs, setNameMs] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      setNotice({ tone: 'ok', text: done });
      onChanged();
      return true;
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof ApiError ? err.message : 'Something went wrong. Please try again.' });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const name = nameEn.trim();
    if (await run(() => api.post('/content/folders', { nameEn: name, nameMs: nameMs.trim() }), `“${name}” was added. Choose it when you make or edit a card.`)) {
      setNameEn('');
      setNameMs('');
    }
  }

  return (
    <Panel title="Talk categories" description="Each category is a tab on a child's Talk page. The child sees it once they have a card in it.">
      <ul className="mb-5 divide-y divide-calm-line border-y border-calm-line">
        {library.folders.map((f) => (
          <li key={f.id} className="flex min-h-14 items-center gap-3 py-1.5">
            <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <p className="font-semibold">{f.nameEn}</p>
              <p className="text-xs text-calm-muted">
                {f.nameMs} · {f.cardCount === 1 ? '1 card' : `${f.cardCount} cards`}
              </p>
            </div>
            {f.cardCount === 0 && (
              <button
                type="button"
                aria-label={`Delete ${f.nameEn}`}
                className={buttonClass.danger}
                disabled={busy}
                onClick={() => window.confirm(`Delete the category “${f.nameEn}”?`) && void run(() => api.delete(`/content/folders/${f.id}`), `“${f.nameEn}” was deleted.`)}
              >
                Delete
              </button>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={(e) => void submit(e)} className="space-y-4">
        <h3 className="font-semibold">New category</h3>
        <Field label="Name (English)">
          <input className={inputClass} value={nameEn} onChange={(e) => setNameEn(e.target.value)} required maxLength={40} placeholder="e.g. Numbers" />
        </Field>
        <Field label="Name (Bahasa Melayu)">
          <input className={inputClass} value={nameMs} onChange={(e) => setNameMs(e.target.value)} maxLength={40} placeholder="e.g. Nombor" />
        </Field>
        <button type="submit" className={`${buttonClass.primary} min-h-13 w-full text-lg!`} disabled={busy}>
          Add category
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
