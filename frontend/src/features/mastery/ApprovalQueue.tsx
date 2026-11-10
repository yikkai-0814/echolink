/**
 * Mastery approval queue on the Teacher Dashboard (Proposal Module 3).
 *
 * Shows every card the mastery rule has flagged for the teacher's own
 * students (the backend does the filtering). One click on Approve puts the
 * card on the child's board; "Not yet" keeps it off until the child has
 * practised it again.
 *
 * The list reloads every 15 seconds and whenever the window gets focus, so a
 * suggestion appears soon after the child's session finishes on the tablet.
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { evidenceText, suggestionHeadline, suggestionQuestion, type Suggestion } from './masteryText';

const POLL_MS = 15_000;

export function ApprovalQueue({ onDecided }: { onDecided?: () => void }) {
  const [items, setItems] = useState<Suggestion[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    api
      .get<Suggestion[]>('/mastery/suggestions')
      .then((list) => {
        setItems(list);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
    const timer = window.setInterval(load, POLL_MS);
    window.addEventListener('focus', load);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [load]);

  async function decide(s: Suggestion, action: 'approve' | 'reject') {
    setBusy(s.id);
    try {
      await api.post(`/mastery/suggestions/${s.id}/${action}`);
      setNotice(
        action === 'approve'
          ? `“${s.card.label}” is now on ${s.student.name}’s board.`
          : `“${s.card.label}” stays off ${s.student.name}’s board for now. It will be suggested again after more practice.`,
      );
      onDecided?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
      load(); // 409 (already decided elsewhere) also just refreshes the list
    }
  }

  return (
    <section aria-labelledby="approval-heading" className="mb-10">
      <h2 id="approval-heading" className="mb-3 text-xl font-semibold">
        Mastery approval queue
        {items && items.length > 0 && (
          <span className="ml-2 rounded-full bg-calm-peach px-3 py-0.5 align-middle text-base">{items.length}</span>
        )}
      </h2>

      {notice && (
        <p role="status" className="mb-3 rounded-xl bg-calm-mint px-4 py-2">
          {notice}
        </p>
      )}
      {error && <p className="mb-3 text-calm-muted">{error}</p>}
      {items && items.length === 0 && (
        <p className="rounded-tile border border-dashed border-calm-line px-4 py-6 text-calm-muted">
          No cards waiting for approval. Suggestions appear here when a child masters a word.
        </p>
      )}

      <ul className="grid gap-4">
        {items?.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-4 rounded-tile bg-calm-surface p-4 shadow-soft">
            <img src={s.student.avatarUrl ?? ''} alt="" className="h-14 w-14 rounded-full" />
            <img src={s.card.imageUrl} alt="" className="h-20 w-20 rounded-xl bg-calm-bg object-contain p-1" />
            <div className="min-w-56 flex-1">
              <p className="text-lg font-medium">{suggestionHeadline(s)}</p>
              <p className="text-sm text-calm-muted">{evidenceText(s.evidence)}</p>
              <p className="mt-1">{suggestionQuestion(s)}</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy === s.id}
                onClick={() => void decide(s, 'approve')}
                className="min-h-touch rounded-xl bg-calm-accent px-6 font-semibold text-white disabled:opacity-50"
              >
                Approve
              </button>
              <button
                type="button"
                disabled={busy === s.id}
                onClick={() => void decide(s, 'reject')}
                className="min-h-touch rounded-xl border border-calm-line px-5 text-calm-muted disabled:opacity-50"
              >
                Not yet
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
