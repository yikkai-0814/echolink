/**
 * Pinch-zoom: off on child screens, on in the staff portal.
 *
 * index.html turns zooming off, because an accidental pinch on a child's
 * board moves every card and breaks motor memory. Staff pages have no such
 * risk, and adults on a phone may need to zoom in (WCAG 1.4.4), so the staff
 * layout allows it while it is shown and restores the child setting after.
 */
import { useEffect } from 'react';

const CHILD = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
const STAFF = 'width=device-width, initial-scale=1, viewport-fit=cover';

export function useStaffZoom() {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (!meta) return;
    meta.content = STAFF;
    return () => {
      meta.content = CHILD;
    };
  }, []);
}
