/**
 * The standard button: at least 64 x 64 px (min-h-touch / min-w-touch),
 * soft colours, and tap handling from useCalmTap.
 *
 * Use `onTap` (not onClick) so the 300 ms repeat-tap guard applies.
 */
import type { ReactNode } from 'react';
import { useCalmTap } from './useCalmTap';

type Variant = 'primary' | 'soft' | 'quiet';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-calm-sky text-white',
  soft: 'bg-calm-sky-soft text-calm-ink',
  quiet: 'bg-transparent text-calm-muted border border-calm-line',
};

interface Props {
  onTap: () => void;
  children: ReactNode;
  variant?: Variant;
  disabled?: boolean;
  className?: string;
  label?: string; // accessible name when the content is only an icon
}

/** For staff forms use a normal <button type="submit"> instead. */
export function CalmButton({ onTap, children, variant = 'primary', disabled, className = '', label }: Props) {
  const tap = useCalmTap(() => {
    if (!disabled) onTap();
  });
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      {...tap}
      className={`min-h-touch min-w-touch rounded-2xl px-6 text-lg font-medium transition-colors disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
