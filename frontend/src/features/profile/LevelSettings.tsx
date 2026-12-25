/**
 * The child's levels: one for Learn, one for Numbers. Only a teacher changes
 * them. A tap saves at once (PUT /api/students/:id/levels).
 */
import { useState } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Notice, Panel, Segmented } from '../../components/staffUi';
import type { StudentDetail } from './studentTypes';

/** Levels that are built, with what the child does. Same limits as the server (levelRules.ts). */
const LEVELS = {
  learn: ['Two very different pictures', 'Similar pictures'],
  numbers: ['Know the numbers 1 to 5', 'Count to 5'],
};
type Area = keyof typeof LEVELS;

export function LevelSettings({ student, onSaved }: { student: StudentDetail; onSaved(s: StudentDetail): void }) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  async function set(area: Area, level: number) {
    if (busy) return;
    setBusy(true);
    try {
      onSaved(await api.put<StudentDetail>(`/students/${student.id}/levels`, { area, level }));
      setNotice({ tone: 'ok', text: `Saved. ${student.name} starts ${area === 'learn' ? 'Learn' : 'Numbers'} at level ${level} from the next session.` });
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof ApiError ? e.message : 'Could not save. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  const row = (area: Area, label: string, level: number) => (
    <div>
      <Segmented label={label} value={level} options={LEVELS[area].map((_, i) => ({ value: i + 1, label: `Level ${i + 1}` }))} onChange={(v) => void set(area, v)} />
      <p className="mt-2 text-xs text-calm-muted">{LEVELS[area][level - 1]}</p>
    </div>
  );

  return (
    <Panel title="Levels" description="Only you change these. Each one is saved as soon as you choose it.">
      <div className="grid gap-6 md:grid-cols-2">
        {row('learn', 'Learn', student.settings.learnLevel ?? 1)}
        {row('numbers', 'Numbers', student.settings.numbersLevel ?? 1)}
      </div>
      {notice && (
        <div className="mt-4">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
    </Panel>
  );
}
