/**
 * The sentence strip at the top of the board: [I want] [water] ...
 *
 * - Each card in the strip is a chip (picture + word) with its own small
 *   remove button. Tapping a chip plays the whole sentence, as before.
 * - A large labelled Speak button plays the whole sentence too; Clear empties
 *   the strip (StripButtons; on a phone they sit in the top bar instead).
 * - Fixed number of slots with soft placeholders, so the strip never
 *   changes size as cards are added (layouts that never shift). Phones have
 *   fewer slots (boardArrangement.ts), so every chip stays at least 64 px.
 * - While the sentence is playing, the strip has a soft green outline.
 *
 * Touch targets: every button is at least 64 px, except the chip's remove
 * button: 48 x 48 px (a 32 px circle inside a 48 px hit area). Tapping just
 * outside it plays the sentence instead, which is harmless.
 */
import { CalmButton } from '../../components/CalmButton';
import { ClearIcon, SpeakerIcon } from '../../components/icons';
import { useCalmTap } from '../../components/useCalmTap';
import { sentenceText, type StripItem } from './sentence';

interface Props {
  strip: StripItem[];
  /** Slots on this screen size. */
  slots: number;
  /** Phone size: 64 px chips. */
  small?: boolean;
  /** Clear and Speak at the end of the strip (wide screens). */
  withButtons?: boolean;
  showLabels: boolean;
  speaking: boolean;
  /** @param tapAt the tap's event timestamp (for the dev timing log) */
  onSpeak(tapAt: number): void;
  onRemove(key: number): void;
  onClear(): void;
}

export function SentenceStrip({ strip, slots, small = false, withButtons = true, showLabels, speaking, onSpeak, onRemove, onClear }: Props) {
  const items = Array.from({ length: slots }, (_, i) => strip[i] ?? null);
  const sentence = sentenceText(strip);

  return (
    <div className={`flex shrink-0 items-stretch ${small ? 'h-[4.5rem] w-full gap-2' : 'h-24 gap-3'}`}>
      <div
        role="group"
        aria-label={strip.length ? `Sentence: ${sentence}` : 'Sentence strip (empty)'}
        className={`flex min-w-0 flex-1 items-center bg-calm-surface shadow-soft transition-shadow duration-300 ${small ? 'gap-2 rounded-tile px-1.5' : 'gap-2 rounded-big px-3'} ${speaking ? 'ring-4 ring-calm-glow' : ''}`}
      >
        {items.map((item, i) =>
          item ? (
            <Chip key={item.key} item={item} small={small} sentence={sentence} showLabel={showLabels} onSpeak={onSpeak} onRemove={onRemove} />
          ) : (
            <span key={`empty-${i}`} aria-hidden className={`min-w-0 flex-1 rounded-tile border-2 border-dashed border-calm-line ${small ? 'h-16' : 'h-20'}`} />
          ),
        )}
      </div>
      {withButtons && <StripButtons empty={strip.length === 0} onSpeak={onSpeak} onClear={onClear} />}
    </div>
  );
}

/** Clear and Speak. `small`: 64 px tall (phones: in the top bar or beside the strip). */
export function StripButtons({ small = false, empty, onSpeak, onClear }: { small?: boolean; empty: boolean; onSpeak(tapAt: number): void; onClear(): void }) {
  return (
    <>
      <CalmButton
        variant="quiet"
        label="Clear"
        onTap={onClear}
        disabled={empty}
        className={
          small
            ? 'flex h-16 w-16 shrink-0 flex-col items-center justify-center px-0! text-sm! font-extrabold!'
            : 'flex h-full w-24 flex-col items-center justify-center gap-1 px-0! text-xl! font-extrabold!'
        }
      >
        <ClearIcon className={small ? 'h-7 w-7' : 'h-9 w-9'} />
        Clear
      </CalmButton>
      <CalmButton
        variant="soft"
        label="Speak"
        onTap={() => onSpeak(performance.now())}
        className={
          small
            ? 'flex h-16 w-20 shrink-0 flex-col items-center justify-center rounded-tile! bg-calm-butter! px-0! text-base! font-extrabold!'
            : 'flex h-full w-40 flex-col items-center justify-center gap-1 rounded-big! bg-calm-butter! text-2xl! font-extrabold!'
        }
      >
        <SpeakerIcon className={small ? 'h-8 w-8' : 'h-11 w-11'} />
        Speak
      </CalmButton>
    </>
  );
}

function Chip({
  item,
  small,
  sentence,
  showLabel,
  onSpeak,
  onRemove,
}: {
  item: StripItem;
  small: boolean;
  sentence: string;
  showLabel: boolean;
  onSpeak(t: number): void;
  onRemove(key: number): void;
}) {
  const speak = useCalmTap((e) => onSpeak(e.timeStamp));
  const remove = useCalmTap((e) => {
    e.stopPropagation();
    onRemove(item.key);
  });
  return (
    <span className={`relative min-w-0 flex-1 animate-calm-appear ${small ? 'h-16' : 'h-20'}`}>
      {/* The label scales with the chip (cqw) and may take two lines ("Saya mahu"); the picture takes the rest. */}
      <button
        type="button"
        {...speak}
        aria-label={`Say: ${sentence}`}
        className="flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-tile bg-calm-sky/70 px-1 py-1 [container-type:inline-size]"
      >
        <img src={item.card.imageUrl} alt="" draggable={false} className="min-h-0 w-full max-w-11 flex-1 object-contain" />
        {showLabel && (
          <span className="line-clamp-2 w-full text-center leading-[1.1] font-extrabold hyphens-auto" style={{ fontSize: 'clamp(0.75rem, 17cqw, 1.125rem)' }}>
            {item.card.label}
          </span>
        )}
      </button>
      <button type="button" {...remove} aria-label={`Remove ${item.card.label}`} className="absolute -top-3 -right-2 grid h-12 w-12 place-items-center">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-calm-surface shadow-soft ring-1 ring-calm-line">
          <ClearIcon className="h-6 w-6" />
        </span>
      </button>
    </span>
  );
}
