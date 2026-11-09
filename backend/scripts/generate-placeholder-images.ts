/**
 * Draws simple placeholder pictures (SVG) for every card and student avatar.
 *
 *   npm run assets:images -w backend
 *
 * Output: backend/media/images/<cardKey>.svg and backend/media/avatars/<student>.svg
 * The files are committed, so this only needs re-running after adding cards.
 *
 * To use REAL photos instead: copy e.g. apple.jpg into backend/media/images/,
 * set "image": "apple.jpg" on that card in prisma/seed-data/cards.json and re-seed.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const seedDir = join(here, '..', 'prisma', 'seed-data');
const imagesDir = join(here, '..', 'media', 'images');
const avatarsDir = join(here, '..', 'media', 'avatars');
mkdirSync(imagesDir, { recursive: true });
mkdirSync(avatarsDir, { recursive: true });

// Warm pastel backgrounds (same family as the app palette in theme.css).
const BG = { core: '#DCEBF8', fruit: '#DDF1E4', drinks: '#FFF2CC', avatar: '#ECE5F6' };
const INK = '#3B3747';

// Cards with an open-licensed symbol (see fetch-symbols.ts) or their own
// photo don't need a placeholder.
type Card = { key: string; labelEn: string; emoji?: string; image?: string; symbol?: unknown };
const cards = JSON.parse(readFileSync(join(seedDir, 'cards.json'), 'utf8')) as {
  core: Card[];
  units: Record<string, Card[]>;
};

function cardSvg(card: Card, bg: string): string {
  // Emoji are drawn by the device's emoji font. A card without an emoji gets a
  // simple soft shape and its first letter.
  const art = card.emoji
    ? `<text x="120" y="128" font-size="128" text-anchor="middle" dominant-baseline="middle" font-family="'Segoe UI Emoji','Apple Color Emoji','Noto Color Emoji',sans-serif">${card.emoji}</text>`
    : `<ellipse cx="120" cy="120" rx="70" ry="88" fill="#E8B07A"/>` +
      `<text x="120" y="126" font-size="72" text-anchor="middle" dominant-baseline="middle" fill="${INK}" font-family="system-ui,sans-serif">${card.labelEn[0].toUpperCase()}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <title>${card.labelEn}</title>
  <rect width="240" height="240" rx="28" fill="${bg}"/>
  ${art}
</svg>
`;
}

function avatarSvg(name: string, colour: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <title>${name}</title>
  <rect width="240" height="240" rx="120" fill="${BG.avatar}"/>
  <circle cx="120" cy="96" r="44" fill="${colour}"/>
  <path d="M44 210c8-44 40-68 76-68s68 24 76 68" fill="${colour}"/>
  <text x="120" y="102" font-size="40" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" font-family="system-ui,sans-serif">${name[0]}</text>
</svg>
`;
}

let count = 0;
const needsPlaceholder = (c: Card) => !c.image && !c.symbol;
for (const c of cards.core.filter(needsPlaceholder)) {
  writeFileSync(join(imagesDir, `${c.key}.svg`), cardSvg(c, BG.core));
  count++;
}
for (const [unit, list] of Object.entries(cards.units)) {
  const bg = unit === 'fruit' ? BG.fruit : BG.drinks;
  for (const c of list.filter(needsPlaceholder)) {
    writeFileSync(join(imagesDir, `${c.key}.svg`), cardSvg(c, bg));
    count++;
  }
}

const users = JSON.parse(readFileSync(join(seedDir, 'users.json'), 'utf8')) as {
  students: Array<{ name: string; avatar: string }>;
};
// Mid-tone pastels: dark enough for the white initial to stay readable.
const avatarColours = ['#6F93BC', '#9A7FB8', '#5E9A72', '#C08552'];
users.students.forEach((s, i) => {
  writeFileSync(join(avatarsDir, s.avatar), avatarSvg(s.name, avatarColours[i % avatarColours.length]));
  count++;
});

console.log(`Wrote ${count} placeholder SVGs.`);
