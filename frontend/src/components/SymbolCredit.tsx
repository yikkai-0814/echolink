/**
 * Licence attribution for the ARASAAC pictograms (required by CC BY-NC-SA).
 * Shown on the login screen and in the staff portal footer, but not on the
 * child's learning or board screens, so those stay uncluttered.
 */
export function SymbolCredit({ className = '' }: { className?: string }) {
  return (
    <p className={`text-xs text-calm-muted ${className}`}>
      Pictograms: Sergio Palao, Government of Aragón, from{' '}
      <a href="https://arasaac.org" target="_blank" rel="noreferrer" data-adult-link className="inline-block py-1 underline">
        ARASAAC
      </a>{' '}
      (CC BY-NC-SA 4.0).
    </p>
  );
}
