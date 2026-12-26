/**
 * Pictures the app itself needs: profile animals, the home tiles and the
 * things to count. They are built into the app (from the same files the
 * server uses for the cards), so they always arrive together with an app
 * update and show even if the tablet goes offline straight after it.
 */
import apple from '../../../backend/media/pictures/apple.svg?inline';
import ball from '../../../backend/media/pictures/ball.svg?inline';
import banana from '../../../backend/media/pictures/banana.svg?inline';
import bear from '../../../backend/media/pictures/bear.svg?inline';
import cat from '../../../backend/media/pictures/cat.svg?inline';
import dog from '../../../backend/media/pictures/dog.svg?inline';
import fox from '../../../backend/media/pictures/fox.svg?inline';
import frog from '../../../backend/media/pictures/frog.svg?inline';
import homeLearn from '../../../backend/media/pictures/home-learn.svg?inline';
import homeTalk from '../../../backend/media/pictures/home-talk.svg?inline';
import num from '../../../backend/media/pictures/num.svg?inline';
import orange from '../../../backend/media/pictures/orange.svg?inline';
import owl from '../../../backend/media/pictures/owl.svg?inline';
import panda from '../../../backend/media/pictures/panda.svg?inline';
import pear from '../../../backend/media/pictures/pear.svg?inline';
import rabbit from '../../../backend/media/pictures/rabbit.svg?inline';
import type { Animal } from './avatarChoice';

/** The profile animals, each with its background. */
export const ANIMAL_PICTURES: Record<Animal, { src: string; bg: string }> = {
  bear: { src: bear, bg: '#ffe9b0' },
  panda: { src: panda, bg: '#f6d5dc' },
  rabbit: { src: rabbit, bg: '#d9ebdd' },
  cat: { src: cat, bg: '#d5e5f4' },
  dog: { src: dog, bg: '#dcebf8' },
  fox: { src: fox, bg: '#ddf1e4' },
  owl: { src: owl, bg: '#e4eef7' },
  frog: { src: frog, bg: '#fff0d9' },
};

export const HOME_TILES = { learn: homeLearn, numbers: num, talk: homeTalk };

export interface ThingToCount {
  src: string;
  /** Its name in "How many ... are there?" (numberSounds.ts), also the recording's file name. */
  name: 'apples' | 'balls' | 'bananas' | 'oranges' | 'pears';
}

/** Pictures of exactly one thing, so there is no doubt what to count. */
export const THINGS_TO_COUNT: ThingToCount[] = [
  { name: 'apples', src: apple },
  { name: 'balls', src: ball },
  { name: 'bananas', src: banana },
  { name: 'oranges', src: orange },
  { name: 'pears', src: pear },
];
