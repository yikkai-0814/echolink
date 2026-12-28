/**
 * The teacher's view of a child's communication board (Proposal Module 2):
 *   - the cards on the board, one category (folder) at a time, as the child sees them
 *   - add a card directly ("or the teacher has added directly"), e.g. a
 *     photo made in the Content library
 *   - take a card off the board
 *
 * New cards always go at the END of their folder, so cards the child knows
 * never move (motor memory). The core row is fixed and not shown here.
 */
import { useEffect, useState } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Notice, Panel, Segmented, buttonClass, inputClass } from '../../components/staffUi';
import type { Library } from '../content/contentTypes';

interface BoardCard {
  id: string;
  labelEn: string;
  imageUrl: string;
  folderId: string | null;
  source: 'mastery' | 'teacher';
}

interface Props {
  studentId: string;
  studentName: string;
  /** Cards on each page, e.g. "2x3" (rows x columns). */
  grid: string;
  library: Library;
}

export function BoardEditor({ studentId, studentName, grid, library }: Props) {
  const [board, setBoard] = useState<BoardCard[] | null>(null);
  const [folderId, setFolderId] = useState<string | null>(null);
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

  const folders = library.folders.filter((f) => board.some((c) => c.folderId === f.id));
  const folder = folders.find((f) => f.id === folderId) ?? folders[0];
  const shown = board.filter((c) => c.folderId === folder?.id);
  const [rows, cols] = grid.split('x').map(Number);
  const places = Math.max(1, Math.ceil(shown.length / (rows * cols))) * rows * cols;

  return (
    <>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,23rem)]">
        <Panel
          title={`${studentName}'s Talk board`}
          description="New cards go after the ones already there. I want, Help, Toilet, More and Stop are always above them."
          actions={
            folders.length > 1 && <Segmented label="Category" value={folder.id} options={folders.map((f) => ({ value: f.id, label: f.nameEn }))} onChange={setFolderId} />
          }
        >
          {folders.length === 1 && <h3 className="mb-3 font-semibold">{folder.nameEn}</h3>}
          <ol className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {shown.map((c) => (
              <li key={c.id} className="flex min-h-44 min-w-0 flex-col items-center justify-center rounded-2xl border-2 border-[#a9c4ec] px-1 pt-3 pb-1.5 text-center">
                <img src={c.imageUrl} alt="" className="size-17 object-contain" />
                <p className="mt-1.5 max-w-full text-[1.0625rem] leading-tight font-semibold [overflow-wrap:anywhere]">{c.labelEn}</p>
                <p className="text-xs text-calm-muted">{c.source === 'mastery' ? 'Mastered in Learn' : 'Added by a teacher'}</p>
                <button
                  type="button"
                  aria-label={`Remove ${c.labelEn}`}
                  className="min-h-11 rounded-lg px-3 font-semibold text-[#a8362b] hover:bg-pale disabled:opacity-50"
                  disabled={busy === c.id}
                  onClick={() => window.confirm(`Take “${c.labelEn}” off ${studentName}'s board?`) && void change(c.id, c.labelEn, 'remove')}
                >
                  Remove
                </button>
              </li>
            ))}
            {Array.from({ length: places - shown.length }, (_, i) => (
              <li key={`empty-${i}`} className="grid min-h-44 place-items-center rounded-2xl border-2 border-dashed border-[#cdc5b4] text-calm-muted">
                Empty
              </li>
            ))}
          </ol>
          {board.length === 0 && <p className="mt-3 text-calm-muted">Cards appear here when you approve a word, or when you add one now.</p>}
        </Panel>

        <Panel title="Add a card now" description="For something the child needs before they have mastered it in Learn, or a photo of their own things.">
          <label className="mb-1 block">
            <span className="sr-only">Show cards from</span>
            <select className={inputClass} value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)}>
              <option value="all">All cards</option>
              {library.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nameEn}
                </option>
              ))}
              <option value="none">Talk only, no unit</option>
            </select>
          </label>
          {addable.length === 0 ? (
            <p className="pt-3 text-calm-muted">Every card here is already on the board.</p>
          ) : (
            <ul className="-mr-2 max-h-[34rem] divide-y divide-calm-line overflow-y-auto pr-2">
              {addable.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  <img src={c.imageUrl} alt="" className="size-10 shrink-0 object-contain" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{c.labelEn}</p>
                    <p className="truncate text-xs text-calm-muted">{library.folders.find((f) => f.id === c.folderId)?.nameEn}</p>
                  </div>
                  <button type="button" aria-label={`Add ${c.labelEn}`} className={buttonClass.secondary} disabled={busy === c.id} onClick={() => void change(c.id, c.labelEn, 'add')}>
                    Add
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
