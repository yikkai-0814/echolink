/**
 * Change a card's names, category, unit or picture. The card stays the same
 * card: its place on the Talk boards and all its records are kept.
 */
import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../../services/apiClient';
import { Notice, buttonClass } from '../../components/staffUi';
import type { Library, LibraryCard } from './contentTypes';
import { CardFields, cardFormData, type CardFieldValues } from './CardFields';
import { PhotoPicker } from './PhotoPicker';

interface Props {
  card: LibraryCard;
  library: Library;
  /** `renamed`: the recordings may still say the old name. */
  onSaved(renamed: boolean): void;
  onCancel(): void;
}

export function EditCard({ card, library, onSaved, onCancel }: Props) {
  const [fields, setFields] = useState<CardFieldValues>({ labelEn: card.labelEn, labelMs: card.labelMs ?? '', folderId: card.folderId ?? '', unitId: card.unitId ?? '' });
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const form = cardFormData(fields);
    if (photo) form.append('image', photo, 'photo.jpg');
    try {
      await api.patch(`/content/cards/${card.id}`, form);
      onSaved(fields.labelEn.trim() !== card.labelEn || fields.labelMs.trim() !== (card.labelMs ?? ''));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the card. Please try again.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5 border-t border-calm-line pt-4.5">
      <CardFields library={library} value={fields} onChange={setFields} />
      <PhotoPicker label="New picture (optional)" value={photo} onChange={setPhoto} />
      <p className="text-calm-muted">The change shows for every child who has this card.</p>
      <div className="flex flex-wrap gap-2.5">
        <button type="submit" className={buttonClass.primary} disabled={busy}>
          {busy ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" className={buttonClass.secondary} disabled={busy} onClick={onCancel}>
          Cancel
        </button>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </form>
  );
}
