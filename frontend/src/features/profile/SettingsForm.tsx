/**
 * Student Profile & Sensory Settings (Proposal Module 5), edited by the
 * teacher. This is Step 1 of the Section 5 demo.
 *
 * Only the changed fields are sent (PATCH /api/students/:id/settings). The
 * server checks every value again, including "volume <= maximum".
 * The child's tablet picks the new settings up the next time it shows the
 * home screen or opens the board.
 */
import { useState } from 'react';
import { api, ApiError } from '../../services/apiClient';
import type { ChildSettings } from '../../services/childBundle';
import { Field, Notice, Panel, Segmented, Toggle, buttonClass } from '../../components/staffUi';
import { changedSettings, fromPercent, pickSettings, setMaxVolume, setVolume, toPercent } from './settingsRules';
import type { StudentDetail } from './studentTypes';

export function SettingsForm({ student, onSaved }: { student: StudentDetail; onSaved(s: StudentDetail): void }) {
  const original = pickSettings(student.settings);
  const [edited, setEdited] = useState<ChildSettings>(original);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  const patch = changedSettings(original, edited);
  const dirty = Object.keys(patch).length > 0;
  const set = <K extends keyof ChildSettings>(key: K, value: ChildSettings[K]) => {
    setEdited((s) => ({ ...s, [key]: value }));
    setNotice(null);
  };

  async function save() {
    setBusy(true);
    try {
      const saved = await api.patch<StudentDetail>(`/students/${student.id}/settings`, patch);
      setEdited(pickSettings(saved.settings));
      onSaved(saved);
      setNotice({ tone: 'ok', text: `Saved. ${student.name}'s tablet uses these settings the next time it shows the home screen or the board.` });
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof ApiError ? e.message : 'Could not save. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Sensory settings" description="How the learning screen and the communication board look and sound for this child.">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-5">
          <Field label={`Sound volume: ${toPercent(edited.volume)}%`} hint="Never louder than the maximum below.">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={toPercent(edited.volume)}
              onChange={(e) => {
                setEdited((s) => setVolume(s, fromPercent(Number(e.target.value))));
                setNotice(null);
              }}
              className="h-6 w-full accent-calm-accent"
            />
          </Field>
          <Field label={`Maximum volume: ${toPercent(edited.maxVolume)}%`} hint="A hard limit for sound-sensitive children.">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={toPercent(edited.maxVolume)}
              onChange={(e) => {
                setEdited((s) => setMaxVolume(s, fromPercent(Number(e.target.value))));
                setNotice(null);
              }}
              className="h-6 w-full accent-calm-accent"
            />
          </Field>
          <Toggle label="Animations" hint="Off = no bounce, sway or fade anywhere." checked={edited.animationsOn} onChange={(v) => set('animationsOn', v)} />
          <Toggle label="Names under pictures (Talk)" checked={edited.labelsOn} onChange={(v) => set('labelsOn', v)} />
          <Toggle
            label="Background pictures"
            hint="Soft hills and clouds at the edges of the home screen. Off = plain background."
            checked={edited.backgroundPictures !== false}
            onChange={(v) => set('backgroundPictures', v)}
          />
          <Segmented
            label="Language"
            value={edited.language}
            options={[
              { value: 'en', label: 'English' },
              { value: 'ms', label: 'Bahasa Melayu' },
            ]}
            onChange={(v) => set('language', v)}
          />
        </div>
        <div className="space-y-5">
          <Segmented
            label="Pictures to choose from (Learn)"
            value={edited.matchingChoices}
            options={[0, 2, 3, 4].map((n) => ({ value: n, label: n === 0 ? 'Automatic' : String(n) }))}
            onChange={(v) => set('matchingChoices', v)}
          />
          <p className="-mt-3 text-xs text-calm-muted">Automatic follows the child's Learn level.</p>
          <Segmented
            label="Show the word (Learn)"
            value={edited.showWord ?? 'after'}
            options={[
              { value: 'after', label: 'After' },
              { value: 'always', label: 'Always' },
              { value: 'never', label: 'Never' },
            ]}
            onChange={(v) => set('showWord', v)}
          />
          <p className="-mt-3 text-xs text-calm-muted">After = only once the child has chosen the right picture.</p>
          <Segmented
            label="Board grid size (Talk)"
            value={edited.boardGrid}
            options={(['2x2', '2x3', '3x3'] as const).map((g) => ({ value: g, label: g.replace('x', ' × ') }))}
            onChange={(v) => set('boardGrid', v)}
          />
          <p className="-mt-3 text-xs text-calm-muted">
            Small phones show fewer cards per page when the grid doesn't fit (for example 3 × 3 as 2 × 3). The cards keep their
            order and positions; the rest are on the next page.
          </p>
          <Field
            label={`Mastery threshold: ${toPercent(edited.masteryThreshold)}%`}
            hint="A word is suggested for the board when first-try accuracy over its last 3 sessions at level 2 or higher reaches this."
          >
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={toPercent(edited.masteryThreshold)}
              onChange={(e) => set('masteryThreshold', fromPercent(Number(e.target.value)))}
              className="h-6 w-full accent-calm-accent"
            />
          </Field>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="button" className={buttonClass.primary} disabled={!dirty || busy} onClick={() => void save()}>
          {busy ? 'Saving…' : 'Save settings'}
        </button>
        <button type="button" className={buttonClass.quiet} disabled={!dirty || busy} onClick={() => setEdited(original)}>
          Undo changes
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
