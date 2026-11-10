/**
 * Small building blocks for the Teacher / Admin portal, so every staff
 * screen has the same calm look: panels, labelled fields, buttons, notices.
 * (Child screens use CalmButton / CardTile instead.)
 */
import type { ReactNode } from 'react';

export const buttonClass = {
  primary: 'min-h-11 rounded-xl bg-calm-accent px-5 font-semibold text-white shadow-soft disabled:opacity-50',
  secondary: 'min-h-11 rounded-xl border border-calm-line bg-calm-surface px-4 text-calm-ink disabled:opacity-50',
  quiet: 'min-h-11 rounded-xl px-3 text-calm-muted underline-offset-4 hover:underline disabled:opacity-50',
};

export const inputClass = 'min-h-11 w-full rounded-xl border border-calm-line bg-calm-surface px-3 text-base';

export function Panel({ title, description, actions, children }: { title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-8 rounded-tile bg-calm-surface p-5 shadow-soft">
      <div className="mb-4 flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">{title}</h2>
          {description && <p className="mt-1 text-sm text-calm-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, hint, children, className = '' }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="text-sm font-medium text-calm-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-calm-muted">{hint}</span>}
    </label>
  );
}

/** Success / information line. Errors use the same muted style (no alarming red, see theme.css). */
export function Notice({ tone = 'ok', children }: { tone?: 'ok' | 'error'; children: ReactNode }) {
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl px-4 py-2 ${tone === 'ok' ? 'bg-calm-mint' : 'bg-calm-peach'}`}>
      {children}
    </p>
  );
}

/** A row of mutually exclusive options (e.g. 2 / 3 / 4 choices). */
export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  // NoInfer: T comes from `value` only, so onChange gets the narrow type (e.g. 'en' | 'ms').
  options: Array<{ value: NoInfer<T>; label: string }>;
  onChange(v: NoInfer<T>): void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{label}</legend>
      <div className="inline-flex flex-wrap gap-1 rounded-xl bg-calm-bg p-1">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={`min-h-10 rounded-lg px-4 ${o.value === value ? 'bg-calm-accent font-semibold text-white' : 'text-calm-ink'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange(v: boolean): void; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input type="checkbox" className="h-5 w-5 accent-calm-accent" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="font-medium">{label}</span>
        {hint && <span className="block text-xs text-calm-muted">{hint}</span>}
      </span>
    </label>
  );
}

/** Plays a recording (teachers checking a clip). */
export function PlayButton({ url, label }: { url: string; label: string }) {
  return (
    <button type="button" className="rounded-lg bg-calm-sky px-2 py-1 text-sm" onClick={() => void new Audio(url).play()} aria-label={`Play ${label}`}>
      ▶ {label}
    </button>
  );
}
