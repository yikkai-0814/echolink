/**
 * Admin, "Enrol a student": choose one of the built-in animals as the child's
 * picture. Optional: with none chosen, the child gets the animal the fewest
 * children have. Tapping the chosen one again clears it.
 */
import { AnimalAvatar } from '../../components/AnimalAvatar';
import { ANIMALS, type Animal } from '../../components/avatarChoice';

interface Props {
  value: Animal | null;
  onChange(animal: Animal | null): void;
  /** Animal -> names of the children who already have it. */
  usedBy: Partial<Record<Animal, string[]>>;
}

export function AnimalPicker({ value, onChange, usedBy }: Props) {
  const names = value ? (usedBy[value] ?? []) : [];
  return (
    <div>
      <div role="group" aria-label="Animal pictures" className="grid grid-cols-4 gap-2">
        {ANIMALS.map((a) => {
          const chosen = a === value;
          return (
            <button
              key={a}
              type="button"
              aria-pressed={chosen}
              onClick={() => onChange(chosen ? null : a)}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-xl border-2 px-1 py-2 text-xs font-semibold capitalize ${chosen ? 'border-accent-strong bg-calm-sky' : 'border-transparent hover:bg-calm-bg'}`}
            >
              <AnimalAvatar animal={a} className="size-12" />
              {a}
            </button>
          );
        })}
      </div>
      <p role="status" className="mt-2 text-xs text-calm-muted">
        {names.length > 0 ? `${names.join(' and ')} already ${names.length > 1 ? 'have' : 'has'} the ${value}. A different animal is easier to tell apart.` : value ? '' : 'None chosen: the child gets an animal automatically.'}
      </p>
    </div>
  );
}
