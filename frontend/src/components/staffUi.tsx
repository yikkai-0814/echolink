/**
 * Small building blocks for the Teacher / Admin portal, so every staff
 * screen has the same calm look: panels, tables, labelled fields, buttons,
 * notices. (Child screens use CalmButton / CardTile instead.)
 */
import { useId, type ReactNode } from 'react';
import { CloseIcon } from './icons';

const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[0.625rem] px-4 text-sm font-semibold disabled:opacity-50';
export const buttonClass = {
  primary: `${button} bg-calm-accent text-white hover:bg-accent-strong`,
  secondary: `${button} border border-field bg-calm-surface text-calm-ink hover:bg-pale`,
  quiet: `${button} text-calm-ink hover:bg-calm-bg`,
  danger: `${button} border border-field bg-calm-surface text-[#a8362b] hover:bg-pale`,
};

export const inputClass = 'min-h-12 w-full rounded-[0.625rem] border border-field bg-calm-surface px-4 text-sm';

/** A white box with a thin border: what every panel, table and chart sits in. */
export const boxClass = 'rounded-tile border border-calm-line bg-calm-surface';
export const headingClass = 'text-base leading-snug font-semibold tracking-[-0.01em]';

/** Tables: put them in `table-wrap` inside a box with `overflow-hidden`. */
export const tableClass = {
  head: 'border-b border-calm-line bg-pale',
  th: 'px-3.5 py-2.5 text-sm font-semibold first:pl-5.5',
  row: 'border-b border-track last:border-0',
  td: 'px-3.5 py-3 first:pl-5.5',
};

/** `fill`: takes the full height of its place, and so does what is in it (SwapView). */
export function Panel({ title, description, actions, fill = false, children }: { title: string; fill?: boolean; description?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${boxClass} px-4 py-4 sm:px-5.5 sm:py-5 ${fill ? 'flex min-w-0 flex-1 flex-col' : ''}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-[1_1_12rem]">
          <h2 className={headingClass}>{title}</h2>
          {description && <p className="text-sm text-calm-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

/** A panel of settings, one per row with a line between them (SettingRow). */
export function SettingsPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${boxClass} px-4 pt-4 pb-2 sm:px-5.5`}>
      <h2 className={`${headingClass} pb-3`}>{title}</h2>
      {children}
    </section>
  );
}

/** One setting: its name and a short explanation on the left, the control on the right. */
export function SettingRow({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-calm-line py-4">
      <div className="min-w-0 flex-[1_1_12rem]">
        <p className="font-semibold">{label}</p>
        {hint && <p className="text-xs text-calm-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function Field({ label, hint, children, className = '' }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="block font-semibold text-calm-ink">{label}</span>
      {children}
      {hint && <span className="block text-xs text-calm-muted">{hint}</span>}
    </label>
  );
}

/** Success / information line. Errors use the same muted style (no alarming red, see theme.css). */
export function Notice({ tone = 'ok', children }: { tone?: 'ok' | 'error'; children: ReactNode }) {
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`rounded-[0.625rem] px-4 py-2.5 font-medium ${tone === 'ok' ? 'bg-ok-soft text-ok' : 'bg-warn-soft text-warn'}`}>
      {children}
    </p>
  );
}

/** A short status in a coloured box: "Active", "2 waiting". */
export function Chip({ tone, children }: { tone: 'ok' | 'info' | 'off'; children: ReactNode }) {
  const colour = { ok: 'bg-ok-soft text-ok', info: 'bg-accent-soft text-accent-strong', off: 'bg-calm-bg text-calm-muted' }[tone];
  return <span className={`inline-flex rounded-lg px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${colour}`}>{children}</span>;
}

/** A row of mutually exclusive options (e.g. 2 / 3 / 4 choices). `label` is for screen readers. */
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
    <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-[0.6875rem] bg-calm-bg p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`min-h-11 rounded-lg px-3.75 text-sm font-semibold ${o.value === value ? 'bg-calm-surface' : 'hover:bg-calm-surface/50'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** One setting that is on or off: a SettingRow with a switch. */
export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange(v: boolean): void; hint?: string }) {
  const id = useId();
  return (
    <SettingRow label={label} hint={hint && <span id={id}>{hint}</span>}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        aria-describedby={hint ? id : undefined}
        onClick={() => onChange(!checked)}
        className={`relative h-8.5 w-14.5 shrink-0 rounded-full transition-colors before:absolute before:-inset-1.5 ${checked ? 'bg-calm-accent' : 'bg-[#8a93a3]'}`}
      >
        <span aria-hidden className={`absolute top-1 left-1 size-6.5 rounded-full bg-white transition-transform ${checked ? 'translate-x-6' : ''}`} />
      </button>
    </SettingRow>
  );
}

/** Closes a form or details panel beside a list. */
export function CloseButton({ onClick }: { onClick(): void }) {
  return (
    <button type="button" aria-label="Close" onClick={onClick} className="-mt-2 -mr-2 grid size-11 shrink-0 place-items-center rounded-lg hover:bg-calm-bg">
      <CloseIcon />
    </button>
  );
}

/** Plays a recording (teachers checking a clip). */
export function PlayButton({ url, label }: { url: string; label: string }) {
  return (
    <button type="button" className="min-h-8 rounded-lg bg-accent-soft px-2.5 text-xs font-medium text-accent-strong" onClick={() => void new Audio(url).play()} aria-label={`Play ${label}`}>
      ▶ {label}
    </button>
  );
}
