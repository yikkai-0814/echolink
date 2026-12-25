/**
 * The picture on a folder's tab: bread for food and a ball for play (built
 * into the app, like the profile animals). Any other folder shows the first
 * card the child got in it: new cards come after it, so it stays the same.
 */
import ball from '../../../../backend/media/pictures/ball.svg?inline';
import bread from '../../../../backend/media/pictures/bread.svg?inline';
import type { CardData } from '../../services/childBundle';

const FOLDER_PICTURES: Record<string, string> = { 'food-drinks': bread, play: ball };

export const folderPicture = (key: string, cards: CardData[]): string | undefined => FOLDER_PICTURES[key] ?? cards[0]?.imageUrl;
