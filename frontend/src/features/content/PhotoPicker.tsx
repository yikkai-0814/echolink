/**
 * Choose or take a photo (on a tablet `capture` opens the camera), see a
 * preview, and get a resized picture back (photo.ts).
 */
import { useEffect, useMemo, useState } from 'react';
import { preparePhoto } from './photo';

interface Props {
  label: string;
  value: Blob | null;
  onChange(photo: Blob | null): void;
  /** Round preview for student pictures. */
  round?: boolean;
}

export function PhotoPicker({ label, value, onChange, round = false }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const preview = useMemo(() => (value ? URL.createObjectURL(value) : null), [value]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function choose(file: File | undefined) {
    setError(null);
    if (!file) return onChange(null);
    setBusy(true);
    try {
      onChange(await preparePhoto(file));
    } catch (e) {
      setError((e as Error).message);
      onChange(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <div className={`grid h-28 w-28 shrink-0 place-items-center overflow-hidden border border-dashed border-calm-line bg-calm-bg ${round ? 'rounded-full' : 'rounded-xl'}`}>
        {preview ? <img src={preview} alt="Chosen picture" className="h-full w-full object-contain" /> : <span className="text-xs text-calm-muted">No picture</span>}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <label className="block text-sm font-medium">
          {label}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="environment"
            className="mt-1 block min-h-10 max-w-full text-sm"
            onChange={(e) => void choose(e.target.files?.[0])}
          />
        </label>
        <p className="text-xs text-calm-muted">{busy ? 'Preparing picture…' : 'JPG, PNG or WebP. Big photos are made smaller automatically.'}</p>
        {error && <p className="text-sm text-calm-ink">{error}</p>}
      </div>
    </div>
  );
}
