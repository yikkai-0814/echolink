// @vitest-environment jsdom
/**
 * "All done" is spoken exactly once per session end, even when the screen
 * re-renders with a new speak function (the child's data reloads after the
 * session is uploaded) and under React StrictMode's double effects.
 */
import { StrictMode, act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllDone } from './AllDone';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const screen = (speak: () => void) => <AllDone name="Adam" meadow stars={5} onHome={() => {}} speak={speak} />;

describe('All done', () => {
  it('shows "All done, Adam!" once and speaks it once', () => {
    const speak = vi.fn();
    act(() => root.render(screen(speak)));
    expect(container.querySelectorAll('h1')).toHaveLength(1);
    expect(container.textContent).toContain('All done, Adam!');
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it('does not speak again when the data reloads (a new speak function)', () => {
    const first = vi.fn();
    const second = vi.fn();
    const third = vi.fn();
    act(() => root.render(screen(first)));
    act(() => root.render(screen(second)));
    act(() => root.render(screen(third)));
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    expect(third).not.toHaveBeenCalled();
  });

  it('speaks once under React StrictMode (effects run twice in development)', () => {
    const speak = vi.fn();
    act(() => root.render(<StrictMode>{screen(speak)}</StrictMode>));
    expect(speak).toHaveBeenCalledTimes(1);
  });
});
