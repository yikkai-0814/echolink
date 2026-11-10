/**
 * The sentence strip at the top of the board: [I want] [water] ...
 *
 * - Tapping the strip (or the speaker button) plays the whole sentence.
 * - Fixed number of slots with soft placeholders, so the strip never
 *   changes size as cards are added (layouts that never shift).
 * - While the sentence is playing, the strip has a soft green outline.
 */
import { CalmButton } from '../../components/CalmButton';
import { BackspaceIcon, ClearIcon, SpeakerIcon } from '../../components/icons';
import { useCalmTap } from '../../components/useCalmTap';
import { STRIP_SLOTS, sentenceText, type StripItem } from './sentence';

interface Props {
  strip: StripItem[];
  showLabels: boolean;
  speaking: boolean;
  /** @param tapAt the tap's event timestamp (for the dev timing log) */
  onSpeak(tapAt: number): void;
  onRemoveLast(): void;
  onClear(): void;
}

export function SentenceStrip({ strip, showLabels, speaking, onSpeak, onRemoveLast, onClear }: Props) {
  const tap = useCalmTap((e) => onSpeak(e.timeStamp));
  const slots = Array.from({ length: STRIP_SLOTS }, (_, i) => strip[i] ?? null);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <button
        type="button"
        {...tap}
        aria-label={strip.length ? `Say: ${sentenceText(strip)}` : 'Sentence strip (empty)'}
        className={`flex h-28 min-w-0 flex-1 items-center gap-2 rounded-tile bg-calm-surface px-3 shadow-soft transition-shadow duration-300 ${
          speaking ? 'ring-4 ring-calm-glow' : ''
        }`}
      >
        {slots.map((item, i) =>
          item ? (
            <span key={item.key} className="flex min-w-0 flex-1 animate-calm-appear flex-col items-center gap-1">
              <img src={item.card.imageUrl} alt="" draggable={false} className="h-16 w-16 object-contain" />
              {showLabels && <span className="w-full truncate text-center text-base font-semibold">{item.card.label}</span>}
            </span>
          ) : (
            <span key={`empty-${i}`} aria-hidden className="flex min-w-0 flex-1 justify-center">
              <span className="h-16 w-16 rounded-xl bg-calm-line/50" />
            </span>
          ),
        )}
      </button>
      <CalmButton variant="soft" label="Say it" onTap={() => onSpeak(performance.now())} className="h-24 w-24 rounded-full! bg-calm-butter!">
        <SpeakerIcon className="mx-auto h-12 w-12" />
      </CalmButton>
      <CalmButton variant="quiet" label="Remove last picture" onTap={onRemoveLast} disabled={strip.length === 0} className="h-24 w-20 px-0!">
        <BackspaceIcon className="mx-auto h-10 w-10" />
      </CalmButton>
      <CalmButton variant="quiet" label="Clear" onTap={onClear} disabled={strip.length === 0} className="h-24 w-20 px-0!">
        <ClearIcon className="mx-auto h-10 w-10" />
      </CalmButton>
    </div>
  );
}
