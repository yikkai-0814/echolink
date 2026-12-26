/**
 * Mastery approval queue on the Teacher Dashboard (Proposal Module 3).
 *
 * Shows every card the mastery rule has flagged for the teacher's own
 * students (the backend does the filtering), one per row: the child, the
 * word, the evidence ("3 of 3 first try") and two buttons. "Add to board"
 * puts the card on the child's board; "Not yet" (the reject endpoint) keeps
 * it off until the child has practised it again.
 *
 * The list reloads every 15 seconds and whenever the window gets focus, so a
 * suggestion appears soon after the child's session finishes on the tablet.
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { markRefreshed } from '../../services/staffLive';
import { ChildAvatar } from '../../components/ChildAvatar';
import { Chip, Notice, boxClass, buttonClass, headingClass } from '../../components/staffUi';
import { evidenceText, shortEvidence, suggestionHeadline, type Suggestion } from './masteryText';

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
    <section aria-labelledby="approval-heading" className={`${boxClass} px-5.5 pt-5 pb-2.5`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="approval-heading" className={headingClass}>
          Waiting for your approval
        </h2>
        {items && items.length > 0 && <Chip tone="info">{items.length} waiting</Chip>}
      </div>

      {notice && (
        <div className="mt-3">
          <Notice>{notice}</Notice>
        </div>
      )}
      {error && <p className="mt-3 text-calm-muted">{error}</p>}
      {items && items.length === 0 && <p className="py-6 text-calm-muted">Nothing waiting. A word appears here when a child has learned it.</p>}

      <ul className="mt-1.5 divide-y divide-calm-line">
        {items?.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 py-4">
            <ChildAvatar id={s.student.id} avatarUrl={s.student.avatarUrl} animal={s.student.avatarAnimal} className="size-11.5" />
            <img src={s.card.imageUrl} alt="" className="size-11.5 object-contain" />
            <div className="min-w-0 flex-[1_1_13rem]">
              <p className="text-base leading-snug font-semibold">{suggestionHeadline(s)}</p>
              <p className="text-xs text-calm-muted" title={evidenceText(s.evidence)}>
                {shortEvidence(s.evidence)}, last {s.evidence.sessionIds.length} sessions
                {s.folderName && `. Goes in ${s.folderName}`}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={busy === s.id} onClick={() => void decide(s, 'reject')} className={buttonClass.secondary}>
                Not yet
              </button>
              <button type="button" disabled={busy === s.id} onClick={() => void decide(s, 'approve')} className={`${buttonClass.primary} min-w-31`}>
                Add to board
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
