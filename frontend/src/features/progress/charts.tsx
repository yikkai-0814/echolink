/**
 * Staff charts (Recharts). Design rules:
 * - One series per chart, in the brand accent (#41709f, 5.2:1 on white), so
 *   no legend is needed: the card title names the series.
 * - 2 px line, 8 px markers; bars with 4 px rounded tops; one y-axis only.
 * - Recessive solid horizontal gridlines; axis text in the muted text colour.
 * - Hover tooltip on every point / bar, and a "Show as table" view with the
 *   same numbers (screen readers, printing, exact values).
 * - No animation (calm, and nothing moves when the data refreshes).
 * Staff portal only: these files are loaded with the staff pages (lazy
 * routes), never on the child's tablet screens.
 */
import type { ReactNode } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { DayPoint } from './classOverview';

const ACCENT = '#41709f';
const GRID = '#ebe8e3';
const AXIS = '#5d6470';
const pct = (v: number) => `${Math.round(v * 100)}%`;
const axisTick = { fill: AXIS, fontSize: 12 };

function TooltipBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-calm-line bg-calm-surface px-3 py-2 text-sm shadow-lifted">
      <p className="font-semibold">{title}</p>
      <div className="text-calm-muted">{children}</div>
    </div>
  );
}

function DataTable({ head, rows }: { head: string[]; rows: Array<Array<string | number>> }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer text-calm-muted">Show as table</summary>
      <table className="mt-2 w-full text-left tabular-nums">
        <thead className="text-calm-muted">
          <tr>{head.map((h) => <th key={h} className="py-1 pr-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-calm-line">
              {r.map((c, j) => <td key={j} className="py-1 pr-3">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Dashboard: first-try accuracy per day, all students pooled (gaps = no answers that day). */
export function AccuracyTrendChart({ data }: { data: DayPoint[] }) {
  const withData = data.filter((d) => d.accuracy !== null);
  return (
    <figure aria-label="First-try accuracy per day, last 4 weeks">
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} interval={6} />
            <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={pct} tick={axisTick} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ stroke: GRID, strokeWidth: 2 }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as DayPoint | undefined;
                if (!active || !p) return null;
                return (
                  <TooltipBox title={p.label}>{p.accuracy === null ? 'No answers' : `${pct(p.accuracy)} first try (${p.answers} answers)`}</TooltipBox>
                );
              }}
            />
            <Line type="linear" dataKey="accuracy" stroke={ACCENT} strokeWidth={2} dot={{ r: 4, fill: ACCENT, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} connectNulls isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <DataTable head={['Day', 'First-try accuracy', 'Answers']} rows={withData.map((d) => [d.label, pct(d.accuracy!), d.answers])} />
    </figure>
  );
}

/** Dashboard: learning sessions per day, Monday to Sunday of this week. */
export function SessionsPerDayChart({ data }: { data: Array<{ day: string; sessions: number }> }) {
  return (
    <figure aria-label="Learning sessions per day this week">
      <div className="h-60">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -20 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="day" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} />
            <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: '#f1efeb' }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as { day: string; sessions: number } | undefined;
                if (!active || !p) return null;
                return <TooltipBox title={p.day}>{p.sessions === 1 ? '1 session' : `${p.sessions} sessions`}</TooltipBox>;
              }}
            />
            <Bar dataKey="sessions" fill={ACCENT} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <DataTable head={['Day', 'Sessions']} rows={data.map((d) => [d.day, d.sessions])} />
    </figure>
  );
}

export interface SessionPoint {
  label: string;
  unit: string;
  accuracy: number;
  firstTry: number;
  answered: number;
}

/** Student page: first-try accuracy of each session, oldest to newest, with the mastery threshold. */
export function SessionAccuracyChart({ data, threshold }: { data: SessionPoint[]; threshold: number }) {
  return (
    <figure aria-label="First-try accuracy per session">
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 12, right: 16, bottom: 0, left: -12 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} />
            <YAxis domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={pct} tick={axisTick} tickLine={false} axisLine={false} />
            <ReferenceLine
              y={threshold}
              stroke={AXIS}
              strokeWidth={1}
              label={{ value: `Mastery threshold ${pct(threshold)}`, position: 'insideBottomRight', fill: AXIS, fontSize: 12 }}
            />
            <Tooltip
              cursor={{ stroke: GRID, strokeWidth: 2 }}
              content={({ active, payload }) => {
                const p = payload?.[0]?.payload as SessionPoint | undefined;
                if (!active || !p) return null;
                return (
                  <TooltipBox title={`${p.label} · ${p.unit}`}>
                    {pct(p.accuracy)} first try ({p.firstTry} of {p.answered})
                  </TooltipBox>
                );
              }}
            />
            <Line type="linear" dataKey="accuracy" stroke={ACCENT} strokeWidth={2} dot={{ r: 4, fill: ACCENT, stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <DataTable head={['Session', 'Unit', 'First try']} rows={data.map((d) => [d.label, d.unit, `${d.firstTry} of ${d.answered} (${pct(d.accuracy)})`])} />
    </figure>
  );
}
