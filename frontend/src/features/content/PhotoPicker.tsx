/**
 * Picture upload (Content library "New card", Admin "Enrol a student").
 *
 *   ┌ - - - - - - - - - - ┐
 *   |   [image icon]      |   the whole area opens the file picker
 *   |  Tap to add a photo |   (click, tap, or Tab + Enter); a mouse can
 *   |  or drag a photo    |   also drop a photo on it (highlighted while
 *   └ - - - - - - - - - - ┘   dragging over)
 *   [Take photo] [Choose from device]      -> after choosing: preview,
 *                                             [Replace] [Remove]
 *
 * "Take photo" opens the camera on phones and tablets (`capture`). The
 * browser's own file inputs are hidden but stay in the page. Problems (wrong
 * type, too big, unreadable) show right under the area. The photo is scaled
 * down before upload (photo.ts).
 */
import { useEffect, useId, useMemo, useRef, useState, type DragEvent } from 'react';
import { buttonClass } from '../../components/staffUi';
import { CameraIcon, ImageIcon } from '../../components/icons';
import { preparePhoto } from './photo';

/** Originals above this are refused before processing (big phone photos are ~3-8 MB). */
export const MAX_ORIGINAL_BYTES = 20 * 1024 * 1024;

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
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const id = useId();
  const preview = useMemo(() => (value ? URL.createObjectURL(value) : null), [value]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > MAX_ORIGINAL_BYTES) {
      setError('That photo is too big (more than 20 MB). Please choose a smaller one.');
      return;
    }
    setBusy(true);
    try {
      onChange(await preparePhoto(file));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const openFiles = () => fileInput.current?.click();
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void choose(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="space-y-2">
      <p id={`${id}-label`} className="text-sm font-medium">
        {label}
      </p>
      <div
        role="button"
        tabIndex={0}
        aria-labelledby={`${id}-label ${id}-action`}
        aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`}
        onClick={openFiles}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFiles();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={onDrop}
        className={`relative grid w-full cursor-pointer place-items-center overflow-hidden border-2 border-dashed transition-colors ${
          round ? 'aspect-square max-w-44 rounded-full' : 'aspect-[4/3] max-w-xs rounded-xl'
        } ${dragging ? 'border-calm-accent bg-accent-soft' : error ? 'border-warn/60 bg-calm-bg' : 'border-calm-line bg-calm-bg hover:border-calm-accent/60'}`}
      >
        {preview ? (
          <img src={preview} alt={`Chosen picture for ${label.toLowerCase()}`} className="h-full w-full object-contain" />
        ) : (
          <span className="flex flex-col items-center gap-1 p-3 text-center text-sm text-calm-muted">
            <ImageIcon className="h-9 w-9" />
            <span className="font-semibold text-calm-ink">Tap to add a photo</span>
            <span className="hidden pointer-fine:inline">or drag a photo here</span>
          </span>
        )}
        <span id={`${id}-action`} className="sr-only">
          {preview ? 'Replace photo' : 'Add a photo'}
        </span>
        {busy && (
          <span role="status" className="absolute inset-0 grid place-items-center bg-calm-surface/85 text-sm font-medium">
            Preparing picture…
          </span>
        )}
        {dragging && <span className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-sm font-semibold text-accent-strong">Drop to add</span>}
      </div>

      {error && (
        <p id={`${id}-error`} role="alert" className="max-w-xs rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {preview ? (
          <>
            <button type="button" className={buttonClass.secondary} onClick={openFiles} disabled={busy}>
              Replace
            </button>
            <button
              type="button"
              className={buttonClass.secondary}
              disabled={busy}
              onClick={() => {
                setError(null);
                onChange(null);
              }}
            >
              Remove
            </button>
          </>
        ) : (
          <>
            <button type="button" className={`${buttonClass.secondary} inline-flex items-center gap-2`} onClick={() => cameraInput.current?.click()} disabled={busy}>
              <CameraIcon /> Take photo
            </button>
            <button type="button" className={`${buttonClass.secondary} inline-flex items-center gap-2`} onClick={openFiles} disabled={busy}>
              <ImageIcon className="h-5 w-5" /> Choose from device
            </button>
          </>
        )}
      </div>
      <p id={`${id}-help`} className="text-xs text-calm-muted">
        JPG, PNG or WebP, up to 20 MB. Big photos are made smaller automatically.
      </p>

      {/* The browser's own file inputs: hidden, opened by the area and the buttons above. */}
      <input
        ref={fileInput}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          void choose(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          void choose(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
