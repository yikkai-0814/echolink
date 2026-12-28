/**
 * The children who can log in on this tablet without a connection: everyone
 * whose data was loaded here at least once (childBundle.ts keeps it).
 *
 * Kept after logging out, so a shared tablet works all day without Wi-Fi. This
 * opens nothing new: a child's login is one tap on their picture, with no
 * password, and staff logins are never kept here. A child who is no longer in
 * the server's list (inactive or removed) is forgotten the next time the login
 * page gets that list.
 */
import type { StoredAuth } from './authStorage';

export interface Avatar {
  id: string;
  firstName: string;
  avatarUrl: string | null;
  avatarAnimal?: string | null;
}

interface TabletChild {
  avatar: Avatar;
  auth: StoredAuth;
}

const KEY = 'echolink.children';

function load(): TabletChild[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as TabletChild[];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function save(list: TabletChild[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage full or blocked: this tablet then needs a connection to log in.
  }
}

/** Call when a child's data is stored on the tablet. */
export function rememberChild(auth: StoredAuth, student: { name: string; avatarUrl: string | null; avatarAnimal?: string | null }) {
  if (auth.user.role !== 'CHILD') return;
  const { id } = auth.user;
  const child = { auth, avatar: { id, firstName: student.name.split(' ')[0], avatarUrl: student.avatarUrl, avatarAnimal: student.avatarAnimal } };
  const list = load();
  const at = list.findIndex((c) => c.avatar.id === id);
  // In place, so the pictures on the login page keep their order.
  if (at >= 0) list[at] = child;
  else list.push(child);
  save(list);
}

export const childrenOnTablet = (): Avatar[] => load().map((c) => c.avatar);

export const savedLogin = (id: string): StoredAuth | null => load().find((c) => c.avatar.id === id)?.auth ?? null;

/** The server's list has arrived: forget everyone who is not in it. */
export function keepOnly(ids: string[]) {
  const list = load();
  const kept = list.filter((c) => ids.includes(c.avatar.id));
  if (kept.length !== list.length) save(kept);
}
