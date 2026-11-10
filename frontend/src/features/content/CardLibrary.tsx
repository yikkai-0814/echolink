/**
 * The shared card library, grouped by core row / unit / board only.
 * Each card shows which recordings it has (otherwise the tablet uses
 * text-to-speech). The card's maker, or an admin, can record or re-record
 * them here: e.g. an admin records the Bahasa Melayu core row.
 */
import { useCallback, useState } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Notice, Panel, PlayButton, Segmented, buttonClass } from '../../components/staffUi';
import type { ClipKind, Lang, Library, LibraryCard } from './contentTypes';
import { VoiceRecorder } from './VoiceRecorder';
import { extensionFor, promptFor } from './recording';

const LANG_NAME: Record<Lang, string> = { en: 'English', ms: 'BM' };

export function CardLibrary({ library, onChanged }: { library: Library; onChanged(): void }) {
  const [open, setOpen] = useState<string | null>(null);

  const groups: Array<{ title: string; cards: LibraryCard[] }> = [
    { title: 'Core row (on every board)', cards: library.cards.filter((c) => c.isCore) },
    ...library.units.map((u) => ({ title: `${u.nameEn} (unit)`, cards: library.cards.filter((c) => c.unitId === u.id) })),
    { title: 'Board only (no unit)', cards: library.cards.filter((c) => !c.isCore && !c.unitId) },
  ].filter((g) => g.cards.length > 0);

  return (
    <Panel title="Card library" description="Shared by all teachers. A missing recording is read by the tablet's text-to-speech voice instead.">
      {groups.map((g) => (
        <div key={g.title} className="mb-6">
          <h3 className="mb-2 font-semibold">{g.title}</h3>
          <ul className="divide-y divide-calm-line rounded-xl border border-calm-line">
            {g.cards.map((c) => (
              <li key={c.id} className="p-3">
                <div className="flex flex-wrap items-center gap-3">
                  <img src={c.imageUrl} alt="" className="h-14 w-14 rounded-lg bg-calm-bg object-contain p-1" />
                  <div className="min-w-40 flex-1">
                    <p className="font-medium">
                      {c.labelEn}
                      {c.labelMs && <span className="font-normal text-calm-muted"> / {c.labelMs}</span>}
                    </p>
                    <p className="text-xs text-calm-muted">{c.createdBy ? `Made by ${c.createdBy.name}` : (c.imageCredit ?? '')}</p>
                  </div>
                  <AudioStatus card={c} />
                  {c.canEditAudio && (
                    <button type="button" className={buttonClass.secondary} onClick={() => setOpen(open === c.id ? null : c.id)} aria-expanded={open === c.id}>
                      {open === c.id ? 'Close' : 'Record voice'}
                    </button>
                  )}
                </div>
                {open === c.id && <RecordPanel card={c} onSaved={onChanged} />}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Panel>
  );
}

function AudioStatus({ card }: { card: LibraryCard }) {
  const items = (['en', 'ms'] as const).flatMap((lang) =>
    (['word', 'prompt'] as const).map((kind) => ({ lang, kind, url: card.audio[lang][kind] })),
  );
  const recorded = items.filter((i) => i.url);
  if (recorded.length === 0) return <span className="text-xs text-calm-muted">No recordings (text-to-speech)</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {recorded.map((i) => (
        <PlayButton key={`${i.lang}-${i.kind}`} url={i.url!} label={`${LANG_NAME[i.lang]} ${i.kind}`} />
      ))}
    </div>
  );
}

function RecordPanel({ card, onSaved }: { card: LibraryCard; onSaved(): void }) {
  const [language, setLanguage] = useState<Lang>('en');
  const [kind, setKind] = useState<ClipKind>('word'); // core cards only have a word recording
  const [clip, setClip] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const onClip = useCallback((b: Blob | null) => setClip(b), []);

  const label = (language === 'ms' ? card.labelMs : card.labelEn) ?? card.labelEn;
  const script = kind === 'word' ? `Say: “${label}”` : `Say: “${promptFor(label, language)}”`;

  async function save() {
    if (!clip) return;
    setBusy(true);
    const form = new FormData();
    form.append('kind', kind);
    form.append('language', language);
    form.append('audio', clip, `${kind}.${extensionFor(clip.type)}`);
    try {
      await api.put(`/content/cards/${card.id}/audio`, form);
      setNotice({ tone: 'ok', text: 'Recording saved. Tablets use it the next time they load this card.' });
      setClip(null);
      onSaved();
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof ApiError ? e.message : 'Could not save the recording.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl bg-calm-bg p-3">
      <div className="flex flex-wrap gap-4">
        <Segmented
          label="Language"
          value={language}
          options={[
            { value: 'en', label: 'English' },
            { value: 'ms', label: 'Bahasa Melayu' },
          ]}
          onChange={(v) => {
            setLanguage(v);
            setNotice(null);
          }}
        />
        {!card.isCore && (
          <Segmented
            label="Recording"
            value={kind}
            options={[
              { value: 'word', label: 'Word' },
              { value: 'prompt', label: 'Learning prompt' },
            ]}
            onChange={(v) => {
              setKind(v);
              setNotice(null);
            }}
          />
        )}
      </div>
      <VoiceRecorder key={`${language}-${kind}`} label={kind === 'word' ? 'Word' : 'Learning prompt'} script={script} value={clip} onChange={onClip} />
      <button type="button" className={buttonClass.primary} disabled={!clip || busy} onClick={() => void save()}>
        {busy ? 'Saving…' : card.audio[language][kind] ? 'Replace recording' : 'Save recording'}
      </button>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
    </div>
  );
}
