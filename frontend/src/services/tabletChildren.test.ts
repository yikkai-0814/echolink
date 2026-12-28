import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoredAuth } from './authStorage';
import { childrenOnTablet, keepOnly, rememberChild, savedLogin } from './tabletChildren';

const storage = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k),
});
const auth = (id: string, token = `token-${id}`, role: StoredAuth['user']['role'] = 'CHILD'): StoredAuth => ({ token, user: { id, role, name: id } });
const student = (name: string) => ({ name, avatarUrl: null, avatarAnimal: 'cat' });

describe('children who can log in without a connection', () => {
  beforeEach(() => storage.clear());

  it('nobody at first, then each child who has used this tablet', () => {
    expect(childrenOnTablet()).toEqual([]);
    expect(savedLogin('a')).toBeNull();
    rememberChild(auth('a'), student('Adam Demo'));
    rememberChild(auth('b'), student('Siti'));
    expect(childrenOnTablet().map((c) => c.firstName)).toEqual(['Adam', 'Siti']);
    expect(savedLogin('b')?.token).toBe('token-b');
  });
  it('keeps the newest login, in the same place in the list', () => {
    rememberChild(auth('a'), student('Adam'));
    rememberChild(auth('b'), student('Siti'));
    rememberChild(auth('a', 'newer'), student('Adam'));
    expect(childrenOnTablet().map((c) => c.id)).toEqual(['a', 'b']);
    expect(savedLogin('a')?.token).toBe('newer');
  });
  it('never keeps a teacher or admin', () => {
    rememberChild(auth('t', 'x', 'TEACHER'), student('Teacher'));
    rememberChild(auth('x', 'x', 'ADMIN'), student('Admin'));
    expect(childrenOnTablet()).toEqual([]);
  });
  it('forgets a child who is no longer in the list of the server', () => {
    rememberChild(auth('a'), student('Adam'));
    rememberChild(auth('b'), student('Siti'));
    keepOnly(['b', 'c']);
    expect(childrenOnTablet().map((c) => c.id)).toEqual(['b']);
    expect(savedLogin('a')).toBeNull();
  });
  it('damaged storage counts as nobody', () => {
    storage.set('echolink.children', '{oops');
    expect(childrenOnTablet()).toEqual([]);
  });
});
