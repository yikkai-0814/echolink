/**
 * Mastery approval queue on the Teacher Dashboard (Proposal Module 3).
 *
 * Shows every card the mastery rule has flagged for the teacher's own
 * students (the backend does the filtering), as rich cards: the card's
 * picture, the child, the evidence ("3 of 3 first try") and two buttons.
 * Approve puts the card on the child's board; "Keep practising" (the
 * reject endpoint) keeps it off until the child has practised it again.
 *
 * The list reloads every 15 seconds and whenever the window gets focus, so a
 * suggestion appears soon after the child's session finishes on the tablet.
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { markRefreshed } from '../../services/staffLive';
import { ChildAvatar } from '../../components/ChildAvatar';
import { Notice } from '../../components/staffUi';
import { evidenceText, shortEvidence, type Suggestion } from './masteryText';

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
        markRefreshed();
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
    <section aria-labelledby="approval-heading" className="rounded-tile border border-calm-line bg-calm-surface p-5 shadow-soft">
      <div className="mb-4 flex items-center gap-2">
        <h2 id="approval-heading" className="text-base font-semibold">
          Mastery approval queue
        </h2>
        {items && items.length > 0 && <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">{items.length} waiting</span>}
      </div>

      {notice && (
        <div className="mb-3">
          <Notice>{notice}</Notice>
        </div>
      )}
      {error && <p className="mb-3 text-sm text-calm-muted">{error}</p>}
      {items && items.length === 0 && (
        <p className="rounded-lg border border-dashed border-calm-line px-4 py-6 text-center text-sm text-calm-muted">
          Nothing waiting. A suggestion appears here when a child masters a word.
        </p>
      )}

      <ul className="grid gap-3 xl:grid-cols-2">
        {items?.map((s) => (
          <li key={s.id} className="flex gap-4 rounded-lg border border-calm-line p-3">
            <img src={s.card.imageUrl} alt="" className="h-24 w-24 shrink-0 rounded-lg bg-calm-bg object-contain p-1" />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-center gap-2">
                <ChildAvatar id={s.student.id} avatarUrl={s.student.avatarUrl} animal={s.student.avatarAnimal} className="h-7 w-7" />
                <span className="truncate text-sm font-medium">{s.student.name}</span>
              </div>
              <p className="mt-1 text-lg font-semibold leading-tight">“{s.card.label}”</p>
              <p className="text-sm text-calm-muted" title={evidenceText(s.evidence)}>
                <span className="font-semibold text-ok">{shortEvidence(s.evidence)}</span> · last {s.evidence.sessionIds.length} sessions
              </p>
              <p className="text-xs text-calm-muted">{s.folderName ? `Goes on the ${s.folderName} board` : 'Goes on the board'}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy === s.id}
                  onClick={() => void decide(s, 'approve')}
                  className="min-h-9 rounded-lg bg-calm-accent px-4 text-sm font-semibold text-white shadow-soft hover:bg-accent-strong disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={busy === s.id}
                  onClick={() => void decide(s, 'reject')}
                  className="min-h-9 rounded-lg border border-calm-line px-3 text-sm font-medium text-calm-ink hover:bg-calm-bg disabled:opacity-50"
                >
                  Keep practising
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
