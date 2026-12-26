/**
 * "What Adam sees in Talk": the first page of the child's first folder, drawn
 * with the settings as they are being edited (cards per page, names, language).
 */
import { useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import type { ChildSettings } from '../../services/childBundle';
import { Panel } from '../../components/staffUi';
import type { Library } from '../content/contentTypes';

export function TalkPreview({ studentId, studentName, library, settings }: { studentId: string; studentName: string; library: Library | null; settings: ChildSettings }) {
  const [onBoard, setOnBoard] = useState<string[]>([]);
  useEffect(() => {
    // Without the board (offline) the preview shows empty places.
    api.get<Array<{ id: string }>>(`/students/${studentId}/board-cards`).then((cards) => setOnBoard(cards.map((c) => c.id)), () => {});
  }, [studentId]);

  const [rows, cols] = settings.boardGrid.split('x').map(Number);
  const cards = onBoard.flatMap((id) => library?.cards.find((c) => c.id === id) ?? []);
  const folder = library?.folders.find((f) => cards.some((c) => c.folderId === f.id));
  const page = cards.filter((c) => c.folderId === folder?.id).slice(0, rows * cols);

  return (
    <Panel title={`What ${studentName} sees in Talk`} description="Changes as you edit">
      <div className="grid gap-2.25 rounded-2xl bg-[#fff8ee] p-3.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: rows * cols }, (_, i) => {
          const c = page[i];
          return (
            <div key={i} className={`flex h-24 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border-2 bg-white p-1 ${c ? 'border-[#a9c4ec]' : 'border-calm-line'}`}>
              {c && <img src={c.imageUrl} alt={settings.labelsOn ? '' : c.labelEn} className="min-h-0 w-full max-w-12 flex-1 object-contain" />}
              {c && settings.labelsOn && <span className="max-w-full truncate text-xs font-semibold">{(settings.language === 'ms' && c.labelMs) || c.labelEn}</span>}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
