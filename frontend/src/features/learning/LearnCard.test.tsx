// @vitest-environment jsdom
/**
 * "Show the word" in Learn. While the word is hidden it must be nowhere on
 * the page: not as text, and not in the name a screen reader says.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CardData, ShowWord } from '../../services/childBundle';
import type { QuestionProps } from './activityTypes';
import { PictureMatching } from './activities/pictureMatching/PictureMatching';
import type { MatchingQuestion } from './activities/pictureMatching/planQuestions';
import { wordSize } from './LearnCard';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../services/audioService', () => ({ audioService: { chime: vi.fn(), stopVoice: vi.fn() } }));

const card = (key: string) => ({ id: key, key, label: key, imageUrl: `/media/${key}.png` }) as CardData;
const [orange, banana, grape] = ['orange', 'banana', 'grape'].map(card);

let container: HTMLDivElement;
let root: Root;
const onAnswered = vi.fn();
beforeEach(() => {
  window.matchMedia ??= (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as never;
  onAnswered.mockClear();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function show(showWord: ShowWord | undefined) {
  const props = {
    question: { target: banana, choices: [orange, banana, grape] },
    settings: { showWord },
    playPrompt: () => Promise.resolve(),
    playPhrase: () => Promise.resolve(),
    msSincePrompt: () => 1000,
    onAnswered,
    onStar: () => {},
  } as unknown as QuestionProps<MatchingQuestion>;
  act(() => root.render(<PictureMatching {...props} />));
}
const buttons = () => [...container.querySelectorAll('button')];
const names = () => buttons().map((b) => b.getAttribute('aria-label'));
const choose = (i: number) => act(() => void buttons()[i].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })));

describe('Show the word', () => {
  it('After: hidden before the answer and after wrong taps, then only the right word', () => {
    show('after');
    expect(container.textContent).toBe('');
    expect(names()).toEqual(['Picture 1', 'Picture 2', 'Picture 3']);
    choose(0);
    choose(2);
    expect(container.textContent).toBe('');
    choose(1);
    expect(container.textContent).toBe('banana');
    expect(onAnswered).toHaveBeenCalledTimes(1);
    expect(onAnswered).toHaveBeenCalledWith({ targetCardId: 'banana', firstSelectedCardId: 'orange', wrongTaps: 2, responseMs: 1000 });
  });

  it('is After when the stored data is from before the setting existed', () => {
    show(undefined);
    expect(container.textContent).toBe('');
    choose(1);
    expect(container.textContent).toBe('banana');
  });

  it('Always: under every picture from the start', () => {
    show('always');
    expect(container.textContent).toBe('orangebananagrape');
    expect(names()).toEqual(['orange', 'banana', 'grape']);
  });

  it('Never: not even after the right answer', () => {
    show('never');
    choose(1);
    expect(container.textContent).toBe('');
    expect(onAnswered).toHaveBeenCalledTimes(1);
  });

  it('makes long words smaller, so they fit on the card', () => {
    expect(wordSize('orange')).toBe(18);
    expect(wordSize('watermelon')).toBeCloseTo(13.5);
    expect(wordSize('hot chocolate')).toBe(15);
  });
});
