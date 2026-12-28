// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApprovalQueue } from './ApprovalQueue';
import type { LevelSuggestion } from './levelText';
import type { Suggestion } from './masteryText';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('../../services/apiClient', () => ({ api }));

const student = (name: string) => ({ id: name, name, avatarUrl: null, avatarAnimal: 'bear' });
const sessionIds = ['a', 'b', 'c'];
const word: Suggestion = {
  id: 'w1',
  createdAt: '2026-12-28T10:00:00.000Z',
  student: student('Adam'),
  card: { id: 'c1', key: 'apple', label: 'apple', imageUrl: '/apple.svg' },
  folderName: 'Food & Drinks',
  evidence: { sessionIds, answers: 3, firstTryCorrect: 3, accuracy: 1, threshold: 0.8 },
};
const level: LevelSuggestion = {
  id: 'l1',
  createdAt: '2026-12-28T09:00:00.000Z',
  student: student('Siti'),
  area: 'numbers',
  toLevel: 2,
  evidence: { sessionIds, answers: 15, firstTryCorrect: 13 },
};

describe('waiting for approval: words and levels in one list', () => {
  let container: HTMLDivElement;
  let root: Root;
  let levels: LevelSuggestion[];
  beforeEach(async () => {
    vi.clearAllMocks();
    levels = [level];
    api.get.mockImplementation((path: string) => Promise.resolve(path.startsWith('/levels') ? levels : [word]));
    api.post.mockImplementation(() => Promise.resolve((levels = [])));
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    await act(async () => root.render(<ApprovalQueue />));
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });
  const rows = () => [...container.querySelectorAll('li')];
  const click = (label: string, row: number) =>
    act(async () => [...rows()[row].querySelectorAll('button')].find((b) => b.textContent === label)!.click());

  it('shows both, oldest first, with the result', () => {
    expect(container.textContent).toContain('2 waiting');
    expect(rows()[0].textContent).toContain('Siti is ready for Numbers Level\u00a02');
    expect(rows()[0].textContent).toContain('13 of 15 first try, last 3 sessions');
    expect(rows()[1].textContent).toContain('Adam knows “apple”');
  });

  it('"Move up" asks the server, says what happens next, and the row goes', async () => {
    await click('Move up', 0);
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/levels/suggestions/l1/approve');
    expect(container.textContent).toContain('Siti starts Numbers at level 2 from the next session.');
    expect(rows()).toHaveLength(1);
  });

  it('"Not yet" on a level does not touch the word', async () => {
    await click('Not yet', 0);
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/levels/suggestions/l1/reject');
    expect(container.textContent).toContain('Siti stays at Numbers level 1 for now.');
  });

  it('"Add to board" still works for a word', async () => {
    await click('Add to board', 1);
    expect(api.post).toHaveBeenCalledExactlyOnceWith('/mastery/suggestions/w1/approve');
  });
});
