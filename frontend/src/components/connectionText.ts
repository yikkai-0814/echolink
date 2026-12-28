/**
 * What the offline banner and chip say (OfflineNotice.tsx).
 *   offline: no connection; work is saved here and sent later
 *   back:    the connection just came back (shown for BACK_MS, then nothing)
 */
export type ConnectionState = 'offline' | 'back';

/** "Back online" stays this long after its last change. */
export const BACK_MS = 5000;

export interface ConnectionText {
  title: string;
  /** One full sentence (banner). */
  detail: string;
  /** A few words (chip on a tablet). */
  short: string;
  /** One word (chip on a phone). */
  word: string;
}

export function connectionText(state: ConnectionState, queued: number): ConnectionText {
  if (state === 'offline') {
    return {
      title: 'Offline mode',
      detail: 'Everything is saved on this tablet. It will be sent when the internet is back.',
      short: 'Saved here, sent later',
      word: 'Offline',
    };
  }
  return queued > 0
    ? { title: 'Back online', detail: 'Sending the saved work now.', short: 'Sending now', word: 'Online' }
    : { title: 'Back online', detail: 'All saved work has been sent.', short: 'All sent', word: 'Online' };
}
