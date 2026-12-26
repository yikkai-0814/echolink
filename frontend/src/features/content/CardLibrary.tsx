/**
 * The shared card library as a grid of cards, all together or one group at a
 * time (core row, a unit, Talk only). Choosing a card opens CardDetails.
 */
import { useState } from 'react';
import { Segmented, boxClass } from '../../components/staffUi';
import type { Library, LibraryCard } from './contentTypes';

const hasRecording = (c: LibraryCard) => Object.values(c.audio).some((clips) => clips.word || clips.prompt);

export function CardLibrary({ library, selected, onSelect }: { library: Library; selected: string | null; onSelect(cardId: string): void }) {
  const [group, setGroup] = useState('all');

  const groups: Array<{ value: string; label: string; cards: LibraryCard[] }> = [
    { value: 'all', label: 'All', cards: library.cards },
    { value: 'core', label: 'Core row', cards: library.cards.filter((c) => c.isCore) },
    ...library.units.map((u) => ({ value: u.id, label: u.nameEn, cards: library.cards.filter((c) => c.unitId === u.id) })),
    { value: 'talk', label: 'Talk only', cards: library.cards.filter((c) => !c.isCore && !c.unitId) },
  ].filter((g) => g.cards.length > 0);
  const shown = groups.find((g) => g.value === group) ?? groups[0];

  if (!shown) return <p className="text-calm-muted">No cards yet.</p>;
  return (
    <section aria-label="Cards" className={`${boxClass} flex min-w-0 flex-col items-start gap-4.5 p-4 sm:p-5.5`}>
      <Segmented label="Show" value={shown.value} options={groups.map(({ value, label }) => ({ value, label }))} onChange={setGroup} />
      <ul className="grid w-full gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(8.625rem,1fr))]">
        {shown.cards.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={selected === c.id}
              onClick={() => onSelect(c.id)}
              className={`flex h-full w-full flex-col items-center gap-1 rounded-[1.25rem] border px-2 pt-3.5 pb-3 text-center ${selected === c.id ? 'border-calm-accent bg-accent-soft' : 'border-calm-line hover:bg-pale'}`}
            >
              <img src={c.imageUrl} alt="" className="mb-0.5 size-19.5 object-contain" />
              <span className="max-w-full text-lg leading-tight font-semibold [overflow-wrap:anywhere]">{c.labelEn}</span>
              {c.labelMs && <span className="text-calm-muted">{c.labelMs}</span>}
              {!hasRecording(c) && <span className="text-xs text-calm-muted">no recording</span>}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
