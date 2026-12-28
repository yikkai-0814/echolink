/**
 * Shows clearly that the tablet is offline, on every child screen:
 * - OfflineBanner: a wide note at the top of the picture login and home.
 * - OfflineChip: a small one in the top right corner of the other screens
 *   (only an icon and one word on a phone).
 * - OfflineTag: one word under the child's picture (Talk on a phone, where
 *   the top bar is full).
 * All say that the work is saved here and sent later. When the connection is
 * back they say so for a few seconds, then disappear. Calm colours, no sound,
 * nothing to tap; the fade follows the "Animations" setting (theme.css).
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getSyncStatus, subscribeSyncStatus } from '../services/syncManager';
import { BACK_MS, connectionText, type ConnectionState } from './connectionText';
import { OfflineIcon, OnlineIcon } from './icons';

/** null = connected, nothing to show. */
function useConnection() {
  const { online, queued } = useSyncExternalStore(subscribeSyncStatus, getSyncStatus);
  const wasOffline = useRef(!online);
  const [back, setBack] = useState(false);
  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      setBack(false);
      return;
    }
    if (!wasOffline.current) return;
    setBack(true);
    const t = window.setTimeout(() => {
      wasOffline.current = false;
      setBack(false);
    }, BACK_MS);
    return () => window.clearTimeout(t);
  }, [online, queued]);

  const state: ConnectionState | null = !online ? 'offline' : back ? 'back' : null;
  return state && { state, ...connectionText(state, queued) };
}

const TONE: Record<ConnectionState, string> = {
  offline: 'border-[#e3bf6b] bg-[#fff3d3]',
  back: 'border-[#9cc9ab] bg-[#e0f3e6]',
};

const Icon = ({ state, className }: { state: ConnectionState; className: string }) =>
  state === 'offline' ? <OfflineIcon className={className} /> : <OnlineIcon className={className} />;

export function OfflineBanner({ className = '' }: { className?: string }) {
  const c = useConnection();
  if (!c) return null;
  return (
    <div
      role="status"
      className={`mx-auto flex max-w-full shrink-0 animate-calm-appear items-center gap-4 rounded-[1.5rem] border-[3px] px-6 py-2.5 text-calm-ink stacked:gap-3 stacked:px-4 stacked:py-2 compact:gap-3 compact:py-1 ${TONE[c.state]} ${className}`}
    >
      <Icon state={c.state} className="size-10 shrink-0 stacked:size-8 compact:size-7" />
      <p className="min-w-0 text-lg leading-snug font-bold stacked:text-sm compact:text-sm">
        <strong className="block text-2xl leading-tight font-extrabold stacked:text-lg compact:mr-2 compact:inline compact:text-base">{c.title}</strong>
        {c.detail}
      </p>
    </div>
  );
}

export function OfflineChip({ className = '' }: { className?: string }) {
  const c = useConnection();
  if (!c) return null;
  return (
    <div
      role="status"
      aria-label={`${c.title}. ${c.detail}`}
      className={`flex shrink-0 animate-calm-appear items-center gap-2.5 rounded-[1.25rem] border-[3px] py-1.5 pr-4 pl-3 text-calm-ink stacked:w-16 stacked:flex-col stacked:gap-0 stacked:border-2 stacked:px-0 stacked:py-1 compact:w-16 compact:flex-col compact:gap-0 compact:border-2 compact:px-0 compact:py-1 ${TONE[c.state]} ${className}`}
    >
      <Icon state={c.state} className="size-8 shrink-0 stacked:size-6 compact:size-6" />
      <span className="leading-tight whitespace-nowrap stacked:hidden compact:hidden">
        <strong className="block text-lg leading-tight font-extrabold">{c.title}</strong>
        <span className="text-sm font-bold">{c.short}</span>
      </span>
      <strong className="hidden text-sm leading-tight font-extrabold stacked:block compact:block">{c.word}</strong>
    </div>
  );
}

/** Inside a `relative` box around the child's picture. */
export function OfflineTag({ className = '' }: { className?: string }) {
  const c = useConnection();
  if (!c) return null;
  return (
    <strong
      role="status"
      aria-label={`${c.title}. ${c.detail}`}
      className={`pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border-2 px-1.5 text-xs leading-4 font-extrabold text-calm-ink ${TONE[c.state]} ${className}`}
    >
      {c.word}
    </strong>
  );
}
