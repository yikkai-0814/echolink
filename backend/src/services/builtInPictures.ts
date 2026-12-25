/**
 * EchoLink's own pictures for the built-in cards (backend/media/pictures/).
 *
 * The database keeps the address each built-in card was seeded with. Where a
 * card is sent to the app, that address is exchanged here for the new
 * picture, so:
 * - nothing in the database changes, and card ids stay the same (old
 *   sessions, reports and Talk boards keep working)
 * - every page shows the same picture for a word
 * - a teacher's own photo is never touched: only these exact addresses are
 *   exchanged, and uploads have a different one
 * - tablets get the new pictures even with old ones saved: the service worker
 *   keeps a picture by its address, and the address is new
 *
 * Built-in cards that are not listed have no new picture yet and keep theirs.
 */
const NEW_PICTURE: Record<string, string> = {
  'apple.png': 'apple',
  'orange.png': 'orange',
  'pear.png': 'pear',
  'grape.png': 'grape',
  'water.png': 'water',
  'milk.png': 'milk',
  'core-i-want.png': 'want',
  'core-help.png': 'help',
  'core-toilet.png': 'toilet',
  'core-more-5508.png': 'more',
  'core-stop.png': 'stop',
};
const SEEDED = '/media/images/';

/** The picture to show for a card's stored address. */
export function pictureUrl(stored: string): string {
  const name = stored.startsWith(SEEDED) ? NEW_PICTURE[stored.slice(SEEDED.length)] : undefined;
  return name ? `/media/pictures/${name}.svg` : stored;
}
