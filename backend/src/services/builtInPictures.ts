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
 * The old address itself also returns the new picture (app.ts), for an app
 * version saved on a tablet before this change. The old ARASAAC files are in
 * backend/arasaac/, which is never served.
 *
 * An address that is not listed here is shown as it is.
 */
const NEW_PICTURE: Record<string, string> = {
  'apple.png': 'apple',
  'orange.png': 'orange',
  'pear.png': 'pear',
  'grape.png': 'grape',
  'water.png': 'water',
  'milk.png': 'milk-2', // a cow: the drop on the first one looked like water
  'banana.png': 'banana',
  'mango.png': 'mango',
  'watermelon.png': 'watermelon',
  'pineapple.png': 'pineapple',
  'papaya.png': 'papaya',
  'orange-juice.png': 'orange-juice',
  'tea.png': 'tea',
  'hot-chocolate.png': 'hot-chocolate',
  'coconut-water.png': 'coconut-water',
  'lime-juice.png': 'lime-juice-2',
  'soy-milk.svg': 'soy-milk',
  'core-i-want.png': 'want',
  'core-help.png': 'help',
  'core-toilet.png': 'toilet',
  'core-more-5508.png': 'more',
  'core-more.png': 'more', // the address before 5508
  'core-stop.png': 'stop',
};
const SEEDED = '/media/images/';

/** The picture to show for a card's stored address. */
export function pictureUrl(stored: string): string {
  const file = stored.startsWith(SEEDED) ? stored.slice(SEEDED.length) : '';
  const name = Object.hasOwn(NEW_PICTURE, file) && NEW_PICTURE[file];
  return name ? `/media/pictures/${name}.svg` : stored;
}
