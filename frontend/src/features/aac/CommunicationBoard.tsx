/**
 * Expressive AAC Engine (Proposal Module 2): the child's communication board.
 *
 *   ┌ [home] (avatar) Adam ★12                      <- child top bar ┐
 *   │ [ (I want x) (water x) [ ] [ ] [ ] [ ] ]  [Clear]  [Speak]      │
 *   │ ┌ Core words ─────────────────────────────┐                     │
 *   │ │ [I want] [Help] [Toilet] [More] [Stop]  │  <- fixed core row  │
 *   │ [Food & Drinks]   ‹ [card] [card] ›           <- folder tabs   │
 *   │ [School]            [card] [    ]                + grid (2x2..) │
 *   └─────────────────────────────────────────────────────────────────┘
 *
 * - The core row is fixed: same five cards, same places, on every folder
 *   and every page (motor planning).
 * - Folders show only the child's unlocked cards (approved by the teacher
 *   through the Mastery Bridge, or added directly). Positions: boardLayout.ts.
 * - Tapping a card speaks its word at once and adds it to the strip.
 *   Tapping the strip speaks the whole sentence from each card's recording
 *   and saves it as an AAC record (recordWriter -> offline queue in phase e).
 * - Performance: every board picture and recording is preloaded as soon as
 *   the board opens, so a tap only has to start an already-decoded sound.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProfile } from '../../app/ProfileProvider';
import { audioService } from '../../services/audioService';
import { preloadImages } from '../../services/imagePreloader';
import { perfLog } from '../../services/perfLog';
import { saveRecord } from '../../services/recordWriter';
import { uuid } from '../../services/uuid';
import type { CardData } from '../../services/childBundle';
import { CardTile } from '../../components/CardTile';
import { CalmButton } from '../../components/CalmButton';
import { HoldButton } from '../../components/HoldButton';
import { useCalmTap } from '../../components/useCalmTap';
import { ChevronLeftIcon, ChevronRightIcon, FOLDER_ICONS, FolderIcon, HomeIcon } from '../../components/icons';
import { ChildTopBar } from '../../components/ChildTopBar';
import { boardFolders, pageCount, pageSlots, parseGrid, type Grid } from './boardLayout';
import { addToStrip, removeItem, sentenceText, type StripItem } from './sentence';
import { SentenceStrip } from './SentenceStrip';

export function CommunicationBoard() {
  const navigate = useNavigate();
  const { bundle, refresh } = useProfile();
  const { settings, coreCards, boardCards, folders } = bundle;
  const lang = settings.language;
  const grid = parseGrid(settings.boardGrid);

  const shelves = useMemo(() => boardFolders(folders, boardCards), [folders, boardCards]);
  const [folderId, setFolderId] = useState<string | null>(null);
  const folder = shelves.find((f) => f.id === folderId) ?? shelves[0] ?? null;
  const [page, setPage] = useState(0);
  const pages = folder ? pageCount(folder.cards.length, grid) : 1;
  const currentPage = Math.min(page, pages - 1);

  const [strip, setStrip] = useState<StripItem[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const speakRun = useRef(0);
  const [bounce, setBounce] = useState({ cardId: '', key: 0 });

  // Fetch the latest board when it opens: the teacher may have approved a
  // new card since the child logged in. (If the tablet is offline the
  // previous board simply stays.)
  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Preload every picture and recording on the board.
  const keepImages = useRef<HTMLImageElement[]>([]);
  useEffect(() => {
    const cards = [...coreCards, ...boardCards];
    void audioService.preload(cards.map((c) => c.wordAudioUrl));
    void preloadImages(cards.map((c) => c.imageUrl)).then((imgs) => (keepImages.current = imgs));
  }, [coreCards, boardCards]);

  // Leaving the board stops any sentence that is still playing.
  useEffect(() => () => audioService.stopVoice(), []);

  const tapCard = useCallback(
    (card: CardData, tapAt: number) => {
      perfLog.tap(card.isCore ? 'board: core card' : 'board: card', tapAt);
      if (!audioService.isUnlocked()) audioService.unlock(); // e.g. after a page reload
      speakRun.current++;
      setSpeaking(false);
      void audioService.say({ url: card.wordAudioUrl, text: card.label }, lang);
      setStrip((s) => addToStrip(s, card));
      setBounce((b) => ({ cardId: card.id, key: b.key + 1 }));
    },
    [lang],
  );

  const speakSentence = useCallback(
    (tapAt: number) => {
      if (strip.length === 0) return;
      perfLog.tap('board: sentence', tapAt);
      if (!audioService.isUnlocked()) audioService.unlock();
      const cards = strip.map((i) => i.card);
      // Every sentence is saved the moment it is spoken.
      saveRecord({
        id: uuid(),
        type: 'aac',
        payload: { cardIds: cards.map((c) => c.id), sentenceText: sentenceText(strip), language: lang, createdAt: new Date().toISOString() },
      });
      const run = ++speakRun.current;
      setSpeaking(true);
      void audioService
        .saySequence(cards.map((c) => ({ url: c.wordAudioUrl, text: c.label })), lang)
        .then(() => run === speakRun.current && setSpeaking(false));
    },
    [strip, lang],
  );

  const motionFor = (card: CardData) =>
    bounce.cardId === card.id ? { motion: 'bounce' as const, motionKey: bounce.key } : { motion: null, motionKey: 0 };

  const goHome = useCallback(() => {
    audioService.stopVoice();
    navigate('/child');
  }, [navigate]);

  return (
    <div className="flex h-full flex-col">
      <ChildTopBar start={<HoldButton onHold={goHome} label="Hold for home" hint="Hold to go home" icon={<HomeIcon className="h-7 w-7" />} />} />

      <div className="child-gutter child-bottom flex min-h-0 flex-1 flex-col gap-3">
        <SentenceStrip
          strip={strip}
          showLabels={settings.labelsOn}
          speaking={speaking}
          onSpeak={speakSentence}
          onRemove={(key) => setStrip((s) => removeItem(s, key))}
          onClear={() => setStrip([])}
        />

        {/* Core words: never move. Ordered by coreOrder on the server. */}
        <section aria-labelledby="core-words" className="relative shrink-0 rounded-big bg-calm-butter/80 px-4 pt-4 pb-3 ring-2 ring-calm-star/40">
          <h2 id="core-words" className="absolute -top-3 left-6 rounded-full bg-calm-butter px-3 text-base font-extrabold ring-2 ring-calm-star/40">
            Core words
          </h2>
          <div className="mx-auto grid h-32 max-w-3xl grid-cols-5 grid-rows-1 gap-3">
            {coreCards.map((card) => (
              <CardTile
                key={card.id}
                card={card}
                showLabel={settings.labelsOn}
                onTap={(c, e) => tapCard(c, e.timeStamp)}
                fill
                className="h-full"
                {...motionFor(card)}
              />
            ))}
          </div>
        </section>

        <div className="flex min-h-0 flex-1 gap-4">
          {/* Folder tabs in the fixed folder order, in a column beside the grid
              (a landscape tablet has width to spare, not height). 16rem fits the
              longest seeded name, "Makanan & Minuman", on one line; a longer name
              a teacher adds wraps neatly inside its tab. */}
          <nav aria-label="Folders" className="flex w-64 shrink-0 flex-col gap-3 overflow-y-auto py-1">
            {shelves.map((f) => (
              <FolderTab
                key={f.id}
                name={f.name}
                folderKey={folders.find((x) => x.id === f.id)?.key ?? ''}
                selected={f.id === folder?.id}
                onTap={() => {
                  setFolderId(f.id);
                  setPage(0);
                }}
              />
            ))}
          </nav>

          {/* A size container: the grid below is sized from the space left here. */}
          <main className="flex min-h-0 min-w-0 flex-1 items-center justify-center gap-4 [container-type:size]">
            {folder ? (
              <>
                <PageButton direction="back" hidden={currentPage === 0} onTap={() => setPage(currentPage - 1)} />
                <div className="grid gap-4" style={gridStyle(grid)}>
                  {pageSlots(folder.cards, grid, currentPage).map((card, i) =>
                    card ? (
                      <CardTile
                        key={card.id}
                        card={card}
                        showLabel={settings.labelsOn}
                        onTap={(c, e) => tapCard(c, e.timeStamp)}
                        fill
                        className="h-full"
                        {...motionFor(card)}
                      />
                    ) : (
                      // Empty slot: keeps the grid's shape, so cards never shift.
                      <span key={`empty-${i}`} aria-hidden className="rounded-tile border-2 border-dashed border-calm-line" />
                    ),
                  )}
                </div>
                <PageButton direction="next" hidden={currentPage >= pages - 1} onTap={() => setPage(currentPage + 1)} />
              </>
            ) : (
              <p className="text-3xl font-bold text-calm-muted">Your teacher will add more pictures here.</p>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

/**
 * Card size for the grid: as big as fits in the space beside the folder tabs
 * (cqh/cqw = % of the <main> size container), never smaller than the 64 px
 * touch minimum. A tile is at most as wide as it is tall; the picture inside
 * shrinks to leave room for the label (CardTile `fill`). Sizes are fixed per
 * grid, so every page and every folder looks the same.
 * 10rem = the two page buttons and their gaps.
 */
function gridStyle({ rows, cols }: Grid): CSSProperties {
  const rowHeight = `max(5rem, min(22rem, calc((100cqh - ${rows - 1}rem) / ${rows})))`;
  const colWidth = `max(4rem, min(20rem, calc((100cqw - 10rem - ${cols - 1}rem) / ${cols}), ${rowHeight}))`;
  return { gridTemplateColumns: `repeat(${cols}, ${colWidth})`, gridTemplateRows: `repeat(${rows}, ${rowHeight})` };
}

/** A folder tab: its icon (chosen by the folder's key, which is data) and name. */
function FolderTab({ name, folderKey, selected, onTap }: { name: string; folderKey: string; selected: boolean; onTap(): void }) {
  const tap = useCalmTap(onTap);
  const Icon = FOLDER_ICONS[folderKey] ?? FolderIcon;
  return (
    <button
      type="button"
      {...tap}
      aria-pressed={selected}
      className={`flex min-h-touch w-full shrink-0 items-center gap-2.5 rounded-tile px-3.5 py-2 text-left text-lg leading-tight font-extrabold text-balance ${
        selected ? 'bg-calm-sky text-calm-ink shadow-soft ring-2 ring-calm-accent/40' : 'border-2 border-calm-line bg-calm-surface text-calm-muted'
      }`}
    >
      <Icon className="h-7 w-7 shrink-0" />
      {name}
    </button>
  );
}

/** Previous / next page. Always takes up its space (just invisible when not needed). */
function PageButton({ direction, hidden, onTap }: { direction: 'back' | 'next'; hidden: boolean; onTap(): void }) {
  const Icon = direction === 'back' ? ChevronLeftIcon : ChevronRightIcon;
  return (
    <div className={hidden ? 'invisible' : ''} aria-hidden={hidden}>
      <CalmButton variant="soft" label={direction === 'back' ? 'Previous page' : 'Next page'} onTap={onTap} disabled={hidden} className="h-24 w-16 px-0!">
        <Icon className="mx-auto h-10 w-10" />
      </CalmButton>
    </div>
  );
}
