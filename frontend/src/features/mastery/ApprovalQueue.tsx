/**
 * "Waiting for your approval" on the Teacher Dashboard: everything the app
 * suggests and only a teacher decides, for the teacher's own students (the
 * backend does the filtering), oldest first, one per row:
 *   - a word the child has learned (Proposal Module 3): "Add to board" puts
 *     the card on the child's board, "Not yet" keeps it off until the child
 *     has practised it again
 *   - a child who is ready for the next Learn or Numbers level: "Move up"
 *     changes the level, "Not yet" leaves it
 *
 * The list reloads every 15 seconds and whenever the window gets focus, so a
 * suggestion appears soon after the child's session finishes on the tablet.
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { markRefreshed } from '../../services/staffLive';
import { ChildAvatar } from '../../components/ChildAvatar';
import { HOME_TILES } from '../../components/pictures';
import { Chip, Notice, boxClass, buttonClass, headingClass } from '../../components/staffUi';
import { levelEvidence, levelHeadline, levelNotice, type LevelSuggestion } from './levelText';
import { evidenceText, shortEvidence, suggestionHeadline, type Suggestion } from './masteryText';

const POLL_MS = 15_000;
type Action = 'approve' | 'reject';

/** One row, whatever it is about. */
interface Item {
  id: string;
  /** API address of this suggestion; the decision goes after it. */
  path: string;
  createdAt: string;
  student: Suggestion['student'];
  picture: string;
  headline: string;
  detail: string;
  title?: string;
  yes: string;
  notice(action: Action): string;
}

const wordItem = (s: Suggestion): Item => ({
  id: s.id,
  path: `/mastery/suggestions/${s.id}`,
  createdAt: s.createdAt,
  student: s.student,
  picture: s.card.imageUrl,
  headline: suggestionHeadline(s),
  detail: `${shortEvidence(s.evidence)}, last ${s.evidence.sessionIds.length} sessions${s.folderName ? `. Goes in ${s.folderName}` : ''}`,
  title: evidenceText(s.evidence),
  yes: 'Add to board',
  notice: (action) =>
    action === 'approve'
      ? `“${s.card.label}” is now on ${s.student.name}’s board.`
      : `“${s.card.label}” stays off ${s.student.name}’s board for now. It will be suggested again after more practice.`,
});

const levelItem = (s: LevelSuggestion): Item => ({
  id: s.id,
  path: `/levels/suggestions/${s.id}`,
  createdAt: s.createdAt,
  student: s.student,
  picture: HOME_TILES[s.area],
  headline: levelHeadline(s),
  detail: levelEvidence(s),
  yes: 'Move up',
  notice: (action) => levelNotice(s, action),
});

export function ApprovalQueue({ onDecided }: { onDecided?: () => void }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([api.get<Suggestion[]>('/mastery/suggestions'), api.get<LevelSuggestion[]>('/levels/suggestions')])
      .then(([words, levels]) => {
        setItems([...words.map(wordItem), ...levels.map(levelItem)].sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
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

  async function decide(item: Item, action: Action) {
    setBusy(item.id);
    try {
      await api.post(`${item.path}/${action}`);
      setNotice(item.notice(action));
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
      {items && items.length === 0 && <p className="py-6 text-calm-muted">Nothing waiting. Words a child has learned, and children ready for the next level, appear here.</p>}

      <ul className="mt-1.5 divide-y divide-calm-line">
        {items?.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-x-3.5 gap-y-2.5 py-4">
            <ChildAvatar id={s.student.id} avatarUrl={s.student.avatarUrl} animal={s.student.avatarAnimal} className="size-11.5" />
            <img src={s.picture} alt="" className="size-11.5 object-contain" />
            <div className="min-w-0 flex-[1_1_13rem]">
              <p className="text-base leading-snug font-semibold">{s.headline}</p>
              <p className="text-xs text-calm-muted" title={s.title}>
                {s.detail}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={busy === s.id} onClick={() => void decide(s, 'reject')} className={buttonClass.secondary}>
                Not yet
              </button>
              <button type="button" disabled={busy === s.id} onClick={() => void decide(s, 'approve')} className={`${buttonClass.primary} min-w-31`}>
                {s.yes}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
