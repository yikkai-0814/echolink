/**
 * Pictures the app itself needs: profile animals, the Numbers tile and the
 * things to count. They are built into the app (from the same files the
 * server uses for the cards), so they always arrive together with an app
 * update and show even if the tablet goes offline straight after it.
 */
import apple from '../../../backend/media/pictures/apple.svg?inline';
import ball from '../../../backend/media/pictures/ball.svg?inline';
import bear from '../../../backend/media/pictures/bear.svg?inline';
import cat from '../../../backend/media/pictures/cat.svg?inline';
import milk from '../../../backend/media/pictures/milk.svg?inline';
import num from '../../../backend/media/pictures/num.svg?inline';
import orange from '../../../backend/media/pictures/orange.svg?inline';
import panda from '../../../backend/media/pictures/panda.svg?inline';
import pear from '../../../backend/media/pictures/pear.svg?inline';
import rabbit from '../../../backend/media/pictures/rabbit.svg?inline';

/** Animals with a picture, each with its background. The others are drawn in AnimalAvatar.tsx. */
export const ANIMAL_PICTURES = {
  bear: { src: bear, bg: '#ffe9b0' },
  panda: { src: panda, bg: '#f6d5dc' },
  rabbit: { src: rabbit, bg: '#d9ebdd' },
  cat: { src: cat, bg: '#d5e5f4' },
};

export const NUMBERS_TILE = num;

/** Pictures of exactly one thing, so there is no doubt what to count. */
export const THINGS_TO_COUNT = [apple, ball, orange, pear, milk];
