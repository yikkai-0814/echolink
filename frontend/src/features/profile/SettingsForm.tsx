/**
 * Student Profile & Sensory Settings (Proposal Module 5), edited by the
 * teacher. This is Step 1 of the Section 5 demo.
 *
 * Only the changed fields are sent (PATCH /api/students/:id/settings). The
 * server checks every value again, including "volume <= maximum".
 * The child's tablet picks the new settings up the next time it shows the
 * home screen or opens the board.
 */
import { useState, type ReactNode } from 'react';
import { api, ApiError } from '../../services/apiClient';
import type { ChildSettings } from '../../services/childBundle';
import { Notice, SettingRow, SettingsPanel, Segmented, Toggle, buttonClass } from '../../components/staffUi';
import { changedSettings, fromPercent, pickSettings, setMaxVolume, setVolume, toPercent } from './settingsRules';
import type { Library } from '../content/contentTypes';
import type { StudentDetail } from './studentTypes';
import { TalkPreview } from './TalkPreview';

interface Props {
  student: StudentDetail;
  library: Library | null;
  onSaved(s: StudentDetail): void;
  /** Shown under the settings (the learning units, which save on their own). */
  children?: ReactNode;
}

export function SettingsForm({ student, library, onSaved, children }: Props) {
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

  const slider = (label: string, value: number, min: number, change: (fraction: number) => void) => (
    <span className="flex items-center gap-4">
      <input
        type="range"
        aria-label={label}
        min={min}
        max={100}
        step={5}
        value={toPercent(value)}
        onChange={(e) => {
          change(fromPercent(Number(e.target.value)));
          setNotice(null);
        }}
        className="h-8 w-42 accent-calm-accent"
      />
      <span className="w-11 text-right font-semibold tabular-nums">{toPercent(value)}%</span>
    </span>
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,21rem)]">
      <div className="flex min-w-0 flex-col gap-4">
        <SettingsPanel title="Sound and movement">
          <SettingRow label="Volume" hint="Never louder than the maximum below">
            {slider('Volume', edited.volume, 0, (v) => setEdited((s) => setVolume(s, v)))}
          </SettingRow>
          <SettingRow label="Maximum volume" hint="The tablet never goes above this">
            {slider('Maximum volume', edited.maxVolume, 0, (v) => setEdited((s) => setMaxVolume(s, v)))}
          </SettingRow>
          <Toggle label="Animations" hint="Card flips, lifts and sways" checked={edited.animationsOn} onChange={(v) => set('animationsOn', v)} />
          <Toggle
            label="Background pictures"
            hint="The meadow behind Home and All done"
            checked={edited.backgroundPictures !== false}
            onChange={(v) => set('backgroundPictures', v)}
          />
        </SettingsPanel>

        <SettingsPanel title="Learn and Numbers">
          <SettingRow label="Pictures to choose from" hint="Automatic follows the child's Learn level">
            <Segmented
              label="Pictures to choose from"
              value={edited.matchingChoices}
              options={[0, 2, 3, 4].map((n) => ({ value: n, label: n === 0 ? 'Automatic' : String(n) }))}
              onChange={(v) => set('matchingChoices', v)}
            />
          </SettingRow>
          <SettingRow label="Show the word" hint="After = once the child has chosen the right picture">
            <Segmented
              label="Show the word"
              value={edited.showWord ?? 'after'}
              options={[
                { value: 'after', label: 'After' },
                { value: 'always', label: 'Always' },
                { value: 'never', label: 'Never' },
              ]}
              onChange={(v) => set('showWord', v)}
            />
          </SettingRow>
          <SettingRow label="Mastery" hint="First-try accuracy needed over 3 sessions at Level 2 before a word is suggested for the board">
            {slider('Mastery', edited.masteryThreshold, 50, (v) => set('masteryThreshold', v))}
          </SettingRow>
        </SettingsPanel>

        <SettingsPanel title="Talk">
          <SettingRow label="Language" hint="Words, voice and names">
            <Segmented
              label="Language"
              value={edited.language}
              options={[
                { value: 'en', label: 'English' },
                { value: 'ms', label: 'Bahasa Melayu' },
              ]}
              onChange={(v) => set('language', v)}
            />
          </SettingRow>
          <SettingRow label="Cards on each page" hint="Fewer cards are easier to choose from. A small phone may show fewer; the cards keep their order.">
            <Segmented
              label="Cards on each page"
              value={edited.boardGrid}
              options={(['2x2', '2x3', '3x3'] as const).map((g) => ({ value: g, label: g.replace('x', ' × ') }))}
              onChange={(v) => set('boardGrid', v)}
            />
          </SettingRow>
          <Toggle label="Names under pictures" checked={edited.labelsOn} onChange={(v) => set('labelsOn', v)} />
        </SettingsPanel>

        {/* In view as soon as something changed, so saving is not forgotten. */}
        <div className={`flex flex-wrap items-center gap-2 py-3 ${dirty ? 'sticky bottom-0 z-10 border-t border-calm-line bg-calm-surface' : ''}`}>
          <button type="button" className={buttonClass.primary} disabled={!dirty || busy} onClick={() => void save()}>
            {busy ? 'Saving…' : 'Save settings'}
          </button>
          <button type="button" className={buttonClass.quiet} disabled={!dirty || busy} onClick={() => setEdited(original)}>
            Undo changes
          </button>
          {notice && (
            <div className="min-w-0 flex-[1_1_16rem]">
              <Notice tone={notice.tone}>{notice.text}</Notice>
            </div>
          )}
        </div>
        {children}
      </div>
      <TalkPreview studentId={student.id} studentName={student.name} library={library} settings={edited} />
    </div>
  );
}
