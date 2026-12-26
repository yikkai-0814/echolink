/**
 * One library card: its names, who made it, its recordings (otherwise the
 * tablet uses text-to-speech). The card's maker, or an admin, can record or
 * re-record them here: e.g. an admin records the Bahasa Melayu core row.
 */
import { useCallback, useState } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { CloseButton, Notice, PlayButton, Segmented, boxClass, buttonClass, headingClass } from '../../components/staffUi';
import type { ClipKind, Lang, LibraryCard } from './contentTypes';
import { VoiceRecorder } from './VoiceRecorder';
import { extensionFor, promptFor } from './recording';

const LANG_NAME: Record<Lang, string> = { en: 'English', ms: 'BM' };
const KIND_NAME: Record<ClipKind, string> = { word: 'word', prompt: 'question' };

export function CardDetails({ card, onChanged, onClose }: { card: LibraryCard; onChanged(): void; onClose(): void }) {
  return (
    <section className={`${boxClass} flex flex-col gap-4.5 p-5 sm:p-6`}>
      <div className="flex items-start gap-4">
        <img src={card.imageUrl} alt="" className="size-19 object-contain" />
        <div className="min-w-0 flex-1">
          <h2 className={headingClass}>{card.labelEn}</h2>
          <p className="text-calm-muted">{card.labelMs ?? 'No Bahasa Melayu name'}</p>
          <p className="text-xs text-calm-muted">{card.createdBy ? `Made by ${card.createdBy.name}` : card.imageCredit}</p>
        </div>
        <CloseButton onClick={onClose} />
      </div>
      <AudioStatus card={card} />
      {card.canEditAudio && <RecordPanel card={card} onSaved={onChanged} />}
    </section>
  );
}

function AudioStatus({ card }: { card: LibraryCard }) {
  const items = (['en', 'ms'] as const).flatMap((lang) =>
    (['word', 'prompt'] as const).map((kind) => ({ lang, kind, url: card.audio[lang][kind] })),
  );
  const recorded = items.filter((i) => i.url);
  if (recorded.length === 0) return <p className="text-calm-muted">No recordings yet. The tablet reads this card with its own voice.</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {recorded.map((i) => (
        <PlayButton key={`${i.lang}-${i.kind}`} url={i.url!} label={`${LANG_NAME[i.lang]} ${KIND_NAME[i.kind]}`} />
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
    <div className="flex flex-col items-start gap-3 border-t border-calm-line pt-4.5">
      <h3 className="font-semibold">Your voice</h3>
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
            { value: 'prompt', label: 'Question' },
          ]}
          onChange={(v) => {
            setKind(v);
            setNotice(null);
          }}
        />
      )}
      <div className="w-full">
        <VoiceRecorder key={`${language}-${kind}`} label={kind === 'word' ? 'Word' : 'Question'} script={script} value={clip} onChange={onClip} />
      </div>
      <button type="button" className={buttonClass.primary} disabled={!clip || busy} onClick={() => void save()}>
        {busy ? 'Saving…' : card.audio[language][kind] ? 'Replace recording' : 'Save recording'}
      </button>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
    </div>
  );
}
