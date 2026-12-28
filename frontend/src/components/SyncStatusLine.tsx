/**
 * One small, muted line for ADULTS on the child home screen: are all records
 * on the server yet? (Fault Tolerance made visible for the teacher, without
 * putting anything alarming on the child's screens.)
 *
 *   "All saved"                                  everything is on the server
 *   "Saved on this tablet · 3 waiting to upload" uploading
 *   "Offline · 3 saved on this tablet, sent later" (the banner above says more)
 *   "... 2 kept on this tablet (not accepted)"   parked records
 *
 * Fixed height, so the text changing never moves the layout.
 */
import { useSyncExternalStore } from 'react';
import { getSyncStatus, subscribeSyncStatus } from '../services/syncManager';

export function SyncStatusLine() {
  const s = useSyncExternalStore(subscribeSyncStatus, getSyncStatus);

  let text: string;
  if (!s.online) text = s.queued === 0 ? 'Offline · nothing waiting' : `Offline · ${s.queued} saved on this tablet, sent later`;
  else if (s.queued === 0) text = 'All saved';
  else text = `Saved on this tablet · ${s.queued} waiting to upload`;
  if (s.needsLogin.length > 0) text += ' · log in again to upload';
  if (s.parked > 0) text += ` · ${s.parked} kept on this tablet (not accepted)`;

  return (
    <p role="status" className="min-w-0 truncate rounded-full bg-[#fffdf8]/85 px-3 py-1 text-xs leading-5 font-semibold text-calm-muted" title={s.lastError ?? undefined}>
      {text}
    </p>
  );
}
