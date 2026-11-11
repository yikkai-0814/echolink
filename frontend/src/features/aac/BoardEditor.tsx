/**
 * The teacher's view of a child's communication board (Proposal Module 2):
 *   - the cards on the board, per folder, in board order
 *   - add a card directly ("or the teacher has added directly"), e.g. a
 *     photo made in the Content library
 *   - take a card off the board
 *
 * New cards always go at the END of their folder, so cards the child knows
 * never move (motor memory). The core row is fixed and not shown here.
 */
import { useEffect, useState } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Notice, Panel, buttonClass, inputClass } from '../../components/staffUi';
import type { Library } from '../content/contentTypes';

interface BoardCard {
  id: string;
  labelEn: string;
  imageUrl: string;
  folderId: string | null;
  source: 'mastery' | 'teacher';
}

export function BoardEditor({ studentId, studentName, library }: { studentId: string; studentName: string; library: Library }) {
  const [board, setBoard] = useState<BoardCard[] | null>(null);
  const [unitFilter, setUnitFilter] = useState('all');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  useEffect(() => {
    api.get<BoardCard[]>(`/students/${studentId}/board-cards`).then(setBoard, (e: Error) => setNotice({ tone: 'error', text: e.message }));
  }, [studentId]);

  async function change(cardId: string, label: string, action: 'add' | 'remove') {
    setBusy(cardId);
    try {
      const next =
        action === 'add'
          ? await api.post<BoardCard[]>(`/students/${studentId}/board-cards`, { cardId })
          : await api.delete<BoardCard[]>(`/students/${studentId}/board-cards/${cardId}`);
      setBoard(next);
      setNotice({ tone: 'ok', text: action === 'add' ? `“${label}” is now on ${studentName}'s board.` : `“${label}” was taken off ${studentName}'s board.` });
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof ApiError ? e.message : 'Something went wrong. Please try again.' });
    } finally {
      setBusy(null);
    }
  }

  if (!board) return notice ? <Notice tone="error">{notice.text}</Notice> : <p className="text-calm-muted">Loading…</p>;

  const onBoard = new Set(board.map((c) => c.id));
  const addable = library.cards.filter(
    (c) => !c.isCore && c.folderId && !onBoard.has(c.id) && (unitFilter === 'all' || (unitFilter === 'none' ? !c.unitId : c.unitId === unitFilter)),
  );

  return (
    <>
      {notice && (
        <div className="mb-4">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
      <Panel title="On the board" description="Shown after the fixed core row (I want, Help, Toilet, More, Stop), folder by folder, in this order.">
        {library.folders.map((f) => {
          const cards = board.filter((c) => c.folderId === f.id);
          if (cards.length === 0) return null;
          return (
            <div key={f.id} className="mb-5">
              <h3 className="mb-2 font-semibold">{f.nameEn}</h3>
              <ol className="grid gap-2 [grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr))]">
                {cards.map((c, i) => (
                  <li key={c.id} className="flex items-center gap-3 rounded-xl border border-calm-line p-2">
                    <span className="w-5 text-right text-sm text-calm-muted tabular-nums">{i + 1}</span>
                    <img src={c.imageUrl} alt="" className="h-12 w-12 rounded-lg bg-calm-bg object-contain p-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{c.labelEn}</p>
                      <p className="text-xs text-calm-muted">{c.source === 'mastery' ? 'Mastered in Learn' : 'Added by a teacher'}</p>
                    </div>
                    <button
                      type="button"
                      className={buttonClass.quiet}
                      disabled={busy === c.id}
                      onClick={() => window.confirm(`Take “${c.labelEn}” off ${studentName}'s board?`) && void change(c.id, c.labelEn, 'remove')}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
        {board.length === 0 && <p className="text-calm-muted">Only the core row so far. Cards appear here after mastery approval, or add one below.</p>}
      </Panel>

      <Panel
        title="Add a card directly"
        description="Usually cards arrive through the Mastery Bridge. Add one directly for words the child already uses, or for a photo of their own things."
        actions={
          <label className="text-sm">
            <span className="sr-only">Show cards from</span>
            <select className={inputClass} value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)}>
              <option value="all">All cards</option>
              {library.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nameEn}
                </option>
              ))}
              <option value="none">Board only (no unit)</option>
            </select>
          </label>
        }
      >
        {addable.length === 0 ? (
          <p className="text-calm-muted">Every card here is already on the board.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {addable.map((c) => (
              <li key={c.id} className="flex flex-col items-center gap-2 rounded-xl border border-calm-line p-3 text-center">
                <img src={c.imageUrl} alt="" className="h-16 w-16 object-contain" />
                <span className="text-sm font-medium">{c.labelEn}</span>
                <button type="button" className={buttonClass.secondary} disabled={busy === c.id} onClick={() => void change(c.id, c.labelEn, 'add')}>
                  Add
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
