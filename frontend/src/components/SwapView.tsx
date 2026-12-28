/**
 * A chart or list that can change into a table with the exact numbers, in the
 * same place and at the same size: the first view stays in the page (unseen)
 * and keeps the height, the other one lies over it and scrolls if it is
 * longer. So the boxes around it never move or get empty space.
 *
 * In a stretched box (`flex flex-col`) it takes all the height there is; with
 * `chart` the first view grows with it.
 * On paper the open view is printed in full.
 */
import { useId, useState, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  other: ReactNode;
  /** Button text while the first / the other view shows. */
  showOther: string;
  showFirst: string;
  /** Least height while the other view is open, e.g. "min-h-60" when the first view may be very short. */
  minHeight?: string;
  /** The first view is a chart: it fills this least height, or more. */
  chart?: string;
}

export function SwapView({ children, other, showOther, showFirst, minHeight = '', chart }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="flex flex-1 flex-col">
      <div id={id} className={`relative flex-1 ${chart ?? (open ? minHeight : '')}`}>
        <div className={`${chart ? 'absolute inset-0' : ''} ${open ? 'invisible print:hidden' : ''}`}>{children}</div>
        {open && (
          <div tabIndex={0} role="region" aria-label="Table" className="absolute inset-0 overflow-auto print:static print:overflow-visible">
            {other}
          </div>
        )}
      </div>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="no-print mt-2 min-h-8 self-start text-xs underline underline-offset-4 opacity-85">
        {open ? showFirst : showOther}
      </button>
    </div>
  );
}
