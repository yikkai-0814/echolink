/**
 * One small, muted line for ADULTS on the child home screen: are all records
 * on the server yet? (Fault Tolerance made visible for the teacher, without
 * putting anything alarming on the child's screens.)
 *
 *   "All saved"                                  everything is on the server
 *   "Saved on this tablet · 3 waiting to upload" uploading
 *   "3 waiting to be sent"                        offline (the banner above says so)
 *   "... 2 kept on this tablet (not accepted)"   parked records
 *
 * It lies over the bottom strip, so a longer text (two lines on a phone) never
 * moves the layout.
 */
import { useSyncExternalStore } from 'react';
import { getSyncStatus, subscribeSyncStatus } from '../services/syncManager';

export function SyncStatusLine() {
  const s = useSyncExternalStore(subscribeSyncStatus, getSyncStatus);

  let text: string;
  if (!s.online) text = s.queued === 0 ? 'Nothing waiting to be sent' : `${s.queued} waiting to be sent`;
  else if (s.queued === 0) text = 'All saved';
  else text = `Saved on this tablet · ${s.queued} waiting to upload`;
  if (s.needsLogin.length > 0) text += ' · log in again to upload';
  if (s.parked > 0) text += ` · ${s.parked} kept on this tablet (not accepted)`;

  return (
    <p role="status" className="min-w-0 rounded-2xl bg-[#fffdf8]/85 px-3 py-1 text-xs leading-4 font-semibold text-calm-muted" title={s.lastError ?? undefined}>
      {text}
    </p>
  );
}
