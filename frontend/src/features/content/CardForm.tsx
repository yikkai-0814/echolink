/**
 * New card: a photo of a real object, its name, where it goes (Talk category,
 * learning unit), and the teacher's own recordings of the word and the
 * prompt. Sent as one multipart form to POST /api/content/cards.
 *
 * Recordings are optional: a card without one falls back to text-to-speech
 * on the tablet (audioService.ts), exactly like the seeded cards.
 */
import { useCallback, useState, type FormEvent } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Notice, Panel, Segmented, buttonClass } from '../../components/staffUi';
import type { Lang, Library } from './contentTypes';
import { CardFields, cardFormData, type CardFieldValues } from './CardFields';
import { PhotoPicker } from './PhotoPicker';
import { VoiceRecorder } from './VoiceRecorder';
import { extensionFor, promptFor } from './recording';

export function CardForm({ library, onCreated }: { library: Library; onCreated(): void }) {
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [fields, setFields] = useState<CardFieldValues>({ labelEn: '', labelMs: '', folderId: library.folders[0]?.id ?? '', unitId: '' });
  const { labelEn, labelMs, unitId } = fields;
  const [language, setLanguage] = useState<Lang>('en');
  const [wordAudio, setWordAudio] = useState<Blob | null>(null);
  const [promptAudio, setPromptAudio] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [formKey, setFormKey] = useState(0); // bumping it clears the file inputs

  const spoken = (language === 'ms' ? labelMs : labelEn).trim() || '…';
  const onWord = useCallback((b: Blob | null) => setWordAudio(b), []);
  const onPrompt = useCallback((b: Blob | null) => setPromptAudio(b), []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!photo) return setNotice({ tone: 'error', text: 'Please add a picture.' });
    setBusy(true);
    setNotice(null);
    const form = cardFormData(fields);
    form.append('language', language);
    form.append('image', photo, 'photo.jpg');
    if (wordAudio) form.append('wordAudio', wordAudio, `word.${extensionFor(wordAudio.type)}`);
    if (promptAudio) form.append('promptAudio', promptAudio, `prompt.${extensionFor(promptAudio.type)}`);
    try {
      await api.post('/content/cards', form);
      const unit = library.units.find((u) => u.id === unitId);
      setNotice({
        tone: 'ok',
        text: unit
          ? `“${labelEn.trim()}” was added to ${unit.nameEn}. Children with that unit will practise it under Learn.`
          : `“${labelEn.trim()}” was saved. Add it to a child's board from their page (Board tab).`,
      });
      setPhoto(null);
      setFields({ ...fields, labelEn: '', labelMs: '' });
      setWordAudio(null);
      setPromptAudio(null);
      setFormKey((k) => k + 1);
      onCreated();
    } catch (err) {
      setNotice({ tone: 'error', text: err instanceof ApiError ? err.message : 'Could not save the card. Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="New card" description="Use a photo of the real object the child knows, e.g. their own water bottle.">
      <form key={formKey} onSubmit={(e) => void submit(e)} className="space-y-5">
        <PhotoPicker label="Picture" value={photo} onChange={setPhoto} />

        <CardFields library={library} value={fields} onChange={setFields} />

        <div className="space-y-2.5">
          <h3 className="font-semibold">Your voice</h3>
          <Segmented
            label="Language of your recordings"
            value={language}
            options={[
              { value: 'en', label: 'English' },
              { value: 'ms', label: 'Bahasa Melayu' },
            ]}
            onChange={setLanguage}
          />
          <div className="space-y-2.5">
            <VoiceRecorder label="Word" script={`Say: “${spoken}”`} value={wordAudio} onChange={onWord} />
            <VoiceRecorder label="Question" script={`Say: “${promptFor(spoken, language)}”`} value={promptAudio} onChange={onPrompt} />
          </div>
        </div>

        <button type="submit" className={`${buttonClass.primary} min-h-13 w-full text-lg!`} disabled={busy}>
          {busy ? 'Saving…' : 'Save card'}
        </button>
        {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      </form>
    </Panel>
  );
}
