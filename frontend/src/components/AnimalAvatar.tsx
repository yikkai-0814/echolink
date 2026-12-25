/**
 * Animal avatars for children enrolled without a photo, each on its own
 * background colour, so two children are told apart by shape AND colour.
 * The animals are picture files, shown exactly as they are.
 */
import type { Animal } from './avatarChoice';
import { ANIMAL_PICTURES } from './pictures';

export function AnimalAvatar({ animal, className = 'h-16 w-16' }: { animal: Animal; className?: string }) {
  const { src, bg } = ANIMAL_PICTURES[animal];
  return (
    <span aria-hidden className={`grid place-items-center overflow-hidden rounded-full ${className}`} style={{ background: bg }}>
      <img src={src} alt="" draggable={false} className="h-[76%] w-[76%] object-contain" />
    </span>
  );
}
