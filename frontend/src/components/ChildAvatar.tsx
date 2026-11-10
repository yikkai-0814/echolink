/**
 * The child's picture everywhere (login, child top bar, staff portal):
 * their enrolled photo, or their own illustrated animal (avatarChoice.ts).
 * Always a circle of the given size class.
 */
import { AnimalAvatar } from './AnimalAvatar';
import { animalFor, hasPhoto } from './avatarChoice';

interface Props {
  id: string;
  avatarUrl: string | null | undefined;
  /** Size, e.g. "h-16 w-16". */
  className?: string;
}

export function ChildAvatar({ id, avatarUrl, className = 'h-16 w-16' }: Props) {
  if (hasPhoto(avatarUrl)) {
    return <img src={avatarUrl} alt="" draggable={false} className={`shrink-0 rounded-full bg-calm-lavender object-cover ${className}`} />;
  }
  // rounded-full: any shadow follows the circle, not the square SVG box.
  return <AnimalAvatar animal={animalFor(id)} className={`shrink-0 rounded-full ${className}`} />;
}
