/**
 * The child's levels: one for Learn, one for Numbers. Only a teacher changes
 * them. + and − save at once (PUT /api/students/:id/levels). When the app
 * suggests the next level, a line here says so; it is decided on the dashboard.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../../services/apiClient';
import { Notice, boxClass, buttonClass, headingClass } from '../../components/staffUi';
import type { StudentDetail } from './studentTypes';

/** Levels that are built, with what the child does. Same limits as the server (levelRules.ts). */
const LEVELS = {
  learn: ['Two very different pictures', 'Similar pictures'],
  numbers: ['Know the numbers 1 to 5', 'Count to 5', 'Numbers 6 to 10', 'Add with pictures, up to 5', 'Take away with pictures'],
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

  const box = (area: Area, name: string, level: number) => {
    const top = LEVELS[area].length;
    const ready = student.readyFor?.find((r) => r.area === area);
    const step = (by: number, sign: string, word: string) => (
      <button
        type="button"
        aria-label={`${name}: one level ${word}`}
        disabled={busy || level + by < 1 || level + by > top}
        onClick={() => void set(area, level + by)}
        className={`${buttonClass.secondary} w-11 px-0! text-[1.375rem]! leading-none`}
      >
        {sign}
      </button>
    );
    return (
      <section className={`${boxClass} flex flex-col gap-3.5 px-5.5 py-5`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className={headingClass}>
              {name}, Level {level}
            </h2>
            <p className="text-calm-muted">{LEVELS[area][level - 1]}</p>
          </div>
          <div className="flex gap-2">
            {step(-1, '−', 'down')}
            {step(1, '+', 'up')}
          </div>
        </div>
        <div aria-hidden className="flex gap-1.5">
          {LEVELS[area].map((_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < level ? 'bg-calm-accent' : 'bg-track'}`} />
          ))}
        </div>
        {ready && (
          <p className="font-medium">
            Ready for Level {ready.toLevel}.{' '}
            <Link to="/teacher" className="font-semibold text-accent-strong hover:underline">
              Decide on the dashboard
            </Link>
          </p>
        )}
      </section>
    );
  };

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2">
        {box('learn', 'Learn', student.settings.learnLevel ?? 1)}
        {box('numbers', 'Numbers', student.settings.numbersLevel ?? 1)}
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
    </>
  );
}
