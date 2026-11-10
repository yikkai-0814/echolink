/**
 * The sentence strip at the top of the board: [I want] [water] ...
 *
 * - Each card in the strip is a chip (picture + word) with its own small
 *   remove button. Tapping a chip plays the whole sentence, as before.
 * - A large labelled Speak button plays the whole sentence too; Clear empties
 *   the strip.
 * - Fixed number of slots with soft placeholders, so the strip never
 *   changes size as cards are added (layouts that never shift).
 * - While the sentence is playing, the strip has a soft green outline.
 *
 * Touch targets: every button is at least 64 px, except the chip's remove
 * button: 48 x 48 px (a 32 px circle inside a 48 px hit area), so six chips
 * still fit. Tapping just outside it plays the sentence instead, which is
 * harmless.
 */
import { CalmButton } from '../../components/CalmButton';
import { ClearIcon, SpeakerIcon } from '../../components/icons';
import { useCalmTap } from '../../components/useCalmTap';
import { STRIP_SLOTS, sentenceText, type StripItem } from './sentence';

interface Props {
  strip: StripItem[];
  showLabels: boolean;
  speaking: boolean;
  /** @param tapAt the tap's event timestamp (for the dev timing log) */
  onSpeak(tapAt: number): void;
  onRemove(key: number): void;
  onClear(): void;
}

export function SentenceStrip({ strip, showLabels, speaking, onSpeak, onRemove, onClear }: Props) {
  const slots = Array.from({ length: STRIP_SLOTS }, (_, i) => strip[i] ?? null);
  const sentence = sentenceText(strip);

  return (
    <div className="flex h-24 shrink-0 items-stretch gap-3">
      <div
        role="group"
        aria-label={strip.length ? `Sentence: ${sentence}` : 'Sentence strip (empty)'}
        className={`flex min-w-0 flex-1 items-center gap-2 rounded-big bg-calm-surface px-3 shadow-soft transition-shadow duration-300 ${speaking ? 'ring-4 ring-calm-glow' : ''}`}
      >
        {slots.map((item, i) =>
          item ? (
            <Chip key={item.key} item={item} sentence={sentence} showLabel={showLabels} onSpeak={onSpeak} onRemove={onRemove} />
          ) : (
            <span key={`empty-${i}`} aria-hidden className="h-20 min-w-0 flex-1 rounded-tile border-2 border-dashed border-calm-line" />
          ),
        )}
      </div>
      <CalmButton variant="quiet" label="Clear" onTap={onClear} disabled={strip.length === 0} className="flex h-full w-24 flex-col items-center justify-center gap-1 px-0! text-xl! font-extrabold!">
        <ClearIcon className="h-9 w-9" />
        Clear
      </CalmButton>
      <CalmButton variant="soft" label="Speak" onTap={() => onSpeak(performance.now())} className="flex h-full w-40 flex-col items-center justify-center gap-1 rounded-big! bg-calm-butter! text-2xl! font-extrabold!">
        <SpeakerIcon className="h-11 w-11" />
        Speak
      </CalmButton>
    </div>
  );
}

function Chip({ item, sentence, showLabel, onSpeak, onRemove }: { item: StripItem; sentence: string; showLabel: boolean; onSpeak(t: number): void; onRemove(key: number): void }) {
  const speak = useCalmTap((e) => onSpeak(e.timeStamp));
  const remove = useCalmTap((e) => {
    e.stopPropagation();
    onRemove(item.key);
  });
  return (
    <span className="relative h-20 min-w-0 flex-1 animate-calm-appear">
      <button type="button" {...speak} aria-label={`Say: ${sentence}`} className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-tile bg-calm-sky/70 px-1">
        <img src={item.card.imageUrl} alt="" draggable={false} className="h-11 w-11 object-contain" />
        {showLabel && <span className="w-full truncate text-center text-lg font-extrabold leading-tight">{item.card.label}</span>}
      </button>
      <button type="button" {...remove} aria-label={`Remove ${item.card.label}`} className="absolute -top-3 -right-2 grid h-12 w-12 place-items-center">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-calm-surface shadow-soft ring-1 ring-calm-line">
          <ClearIcon className="h-6 w-6" />
        </span>
      </button>
    </span>
  );
}
