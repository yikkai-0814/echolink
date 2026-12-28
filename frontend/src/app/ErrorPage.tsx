/**
 * Shown when a page cannot be opened (e.g. one of its files did not load).
 * One calm sentence and one way forward; the details go to the browser console.
 */
import { useEffect, useState } from 'react';
import { useRouteError } from 'react-router-dom';
import { reopenApp } from '../services/pwa';

export function ErrorPage() {
  const error = useRouteError();
  const [busy, setBusy] = useState(false);
  useEffect(() => console.error(error), [error]);

  return (
    <main className="child-gutter flex h-full flex-col items-center justify-center gap-6 bg-calm-bg text-center text-calm-ink">
      <h1 className="text-3xl font-extrabold">Let’s open this page again</h1>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void reopenApp();
        }}
        className="h-20 rounded-full bg-[#2f6b4a] px-14 text-2xl font-extrabold text-white shadow-soft disabled:opacity-70"
      >
        {busy ? 'Opening…' : 'Open again'}
      </button>
    </main>
  );
}
