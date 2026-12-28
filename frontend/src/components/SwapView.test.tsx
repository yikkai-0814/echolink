// @vitest-environment jsdom
/** The table takes the chart's place: the chart stays in the page, unseen, so the box keeps its size. */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it } from 'vitest';
import { SwapView } from './SwapView';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('shows the table over the chart, and the chart again', () => {
  const box = document.createElement('div');
  const root = createRoot(box);
  act(() => root.render(<SwapView showOther="Show as table" showFirst="Show as chart" other={<b>numbers</b>}><i>chart</i></SwapView>));
  const button = () => box.querySelector('button')!;
  const chart = () => box.querySelector('i')!.parentElement!;
  expect(box.querySelector('b')).toBeNull();

  act(() => button().click());
  expect(button().textContent).toBe('Show as chart');
  expect(box.querySelector('b')!.parentElement!.className).toContain('absolute');
  expect(chart().className).toContain('invisible');

  act(() => button().click());
  expect(box.querySelector('b')).toBeNull();
  expect(chart().className).not.toContain('invisible');
  act(() => root.unmount());
});
