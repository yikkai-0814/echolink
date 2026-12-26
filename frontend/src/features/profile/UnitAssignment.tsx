/**
 * Which vocabulary units the child practises in Learn (Proposal Module 6:
 * "assign them to students"). Saved as the full list
 * (PUT /api/students/:id/units).
 */
import { useState } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Notice, Panel, buttonClass } from '../../components/staffUi';
import type { Library } from '../content/contentTypes';
import type { StudentDetail } from './studentTypes';

export function UnitAssignment({ student, library, onSaved }: { student: StudentDetail; library: Library; onSaved(s: StudentDetail): void }) {
  const original = new Set(student.units.map((u) => u.id));
  const [chosen, setChosen] = useState(original);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const dirty = chosen.size !== original.size || [...chosen].some((id) => !original.has(id));
  const cardCount = (unitId: string) => library.cards.filter((c) => c.unitId === unitId).length;

  function toggle(id: string) {
    const next = new Set(chosen);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setChosen(next);
    setNotice(null);
  }

  async function save() {
    setBusy(true);
    try {
      const saved = await api.put<StudentDetail>(`/students/${student.id}/units`, { unitIds: [...chosen] });
      onSaved(saved);
      setNotice({ tone: 'ok', text: `Saved. ${student.name} sees ${saved.units.length === 1 ? 'this unit' : 'these units'} under Learn.` });
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof ApiError ? e.message : 'Could not save. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Learning units" description="The units this child can choose under Learn. New units are made in the Content library.">
      <ul className="grid gap-2 sm:grid-cols-2">
        {library.units.map((u) => (
          <li key={u.id}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-[0.625rem] border border-field px-4 py-2 has-checked:border-calm-accent has-checked:bg-accent-soft">
              <input type="checkbox" className="h-5 w-5 accent-calm-accent" checked={chosen.has(u.id)} onChange={() => toggle(u.id)} />
              <span className="flex-1 font-medium">
                {u.nameEn} <span className="font-normal text-calm-muted">/ {u.nameMs}</span>
              </span>
              <span className="text-calm-muted">{cardCount(u.id)} cards</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" className={buttonClass.primary} disabled={!dirty || busy} onClick={() => void save()}>
          {busy ? 'Saving…' : 'Save units'}
        </button>
      </div>
      {notice && (
        <div className="mt-4">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}
    </Panel>
  );
}
