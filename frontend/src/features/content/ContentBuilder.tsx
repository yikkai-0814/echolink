/**
 * Content Builder (Proposal Module 6), for teachers and admins:
 *   - the shared card library, shown as cards; choosing one opens its details,
 *     where recordings can be played, added or replaced
 *   - new card from a photo + the teacher's own recordings (MediaRecorder)
 *     and, for its maker or an admin, the card can be edited or deleted
 *   - new vocabulary unit, and the categories in Talk
 * The details and the forms share the place beside the cards (above them on a
 * narrow screen).
 *
 * Everything here is data (database rows + uploaded files), so new content
 * never needs a code change (Modifiability).
 */
import { useEffect, useRef, useState } from 'react';
import { StaffLayout } from '../../components/StaffLayout';
import { buttonClass } from '../../components/staffUi';
import { CardDetails } from './CardDetails';
import { CardForm } from './CardForm';
import { FolderForm } from './FolderForm';
import { UnitForm } from './UnitForm';
import { CardLibrary } from './CardLibrary';
import { useLibrary } from './useLibrary';

type Side = 'new-card' | 'new-unit' | 'folders' | { cardId: string } | null;

export function ContentBuilder() {
  const { library, error, reload } = useLibrary();
  const refresh = () => void reload();
  const [side, setSide] = useState<Side>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (side) panel.current?.scrollIntoView({ block: 'nearest' });
  }, [side]);

  const close = () => setSide(null);
  const card = side && typeof side === 'object' ? library?.cards.find((c) => c.id === side.cardId) : undefined;

  return (
    <StaffLayout
      title="Content library"
      subtitle="Cards, units, categories and recordings shared by all teachers"
      actions={
        <>
          <button type="button" className={buttonClass.secondary} aria-expanded={side === 'folders'} onClick={() => setSide(side === 'folders' ? null : 'folders')}>
            {side === 'folders' ? 'Close form' : 'Talk categories'}
          </button>
          <button type="button" className={buttonClass.secondary} aria-expanded={side === 'new-unit'} onClick={() => setSide(side === 'new-unit' ? null : 'new-unit')}>
            {side === 'new-unit' ? 'Close form' : 'New unit'}
          </button>
          <button type="button" className={buttonClass.primary} aria-expanded={side === 'new-card'} onClick={() => setSide(side === 'new-card' ? null : 'new-card')}>
            {side === 'new-card' ? 'Close form' : 'New card'}
          </button>
        </>
      }
    >
      {error && <p className="text-calm-muted">{error}</p>}
      {!library && !error && <p className="text-calm-muted">Loading…</p>}
      {library && (
        <div className={`grid items-start gap-5.5 ${side ? 'xl:grid-cols-[minmax(0,1fr)_minmax(22rem,26.5rem)]' : ''}`}>
          {side && (
            <div ref={panel} className="min-w-0 scroll-mt-16 xl:order-1">
              {side === 'new-card' && <CardForm library={library} onCreated={refresh} />}
              {side === 'folders' && <FolderForm library={library} onChanged={refresh} />}
              {side === 'new-unit' && <UnitForm onCreated={refresh} />}
              {card && <CardDetails key={card.id} card={card} library={library} onChanged={refresh} onClose={close} />}
            </div>
          )}
          <CardLibrary library={library} selected={card?.id ?? null} onSelect={(cardId) => setSide(cardId === card?.id ? null : { cardId })} />
        </div>
      )}
    </StaffLayout>
  );
}
