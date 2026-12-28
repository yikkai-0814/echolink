/**
 * Staff charts (Recharts). Design rules:
 * - One series per chart, so no legend is needed: the box title names it.
 * - Bars are light blue; a session bar is green once it reaches the child's
 *   mastery threshold (the dashed line). Every value is also in the table.
 * - The dashboard's trend is a white line on the blue box around it.
 * - Hover tooltip on every point / bar, and a "Show as table" view in the
 *   chart's place (SwapView) with the same numbers (screen readers, printing, exact values).
 * - No animation (calm, and nothing moves when the data refreshes).
 * Staff portal only: these files are loaded with the staff pages (lazy
 * routes), never on the child's tablet screens.
 */
import type { ReactNode } from 'react';
import { Bar, BarChart, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SwapView } from '../../components/SwapView';
import type { DayPoint } from './classOverview';

const BAR = '#7fa6ec'; // --color-meter
const REACHED = '#2c9c66'; // --color-reached
const GRID = '#cfd5df';
const AXIS = '#5a6374';
const pct = (v: number) => `${Math.round(v * 100)}%`;
const axisTick = { fill: AXIS, fontSize: 14 };

function TooltipBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-calm-line bg-calm-surface px-3 py-2 text-calm-ink shadow-lifted">
      <p className="font-semibold">{title}</p>
      <div className="text-calm-muted">{children}</div>
    </div>
  );
}

/** `headClass`: the colour of the box, so rows scroll away under the headings. */
function DataTable({ head, rows, headClass = 'bg-calm-surface' }: { head: string[]; rows: Array<Array<string | number>>; headClass?: string }) {
  return (
    <table className="w-full text-left text-xs tabular-nums">
      <thead className={`sticky top-0 ${headClass}`}>
        <tr>{head.map((h) => <th key={h} className="py-0.5 pr-3 font-semibold">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t border-current/20">
            {r.map((c, j) => <td key={j} className="py-px pr-3">{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const SWAP = { showOther: 'Show as table', showFirst: 'Show as chart' };

/** Dashboard: first-try accuracy per day, all students pooled (gaps = no answers that day). White on the blue box. */
export function AccuracyTrendChart({ data }: { data: DayPoint[] }) {
  const withData = data.filter((d) => d.accuracy !== null);
  const white = { fill: '#fff', fontSize: 14 };
  return (
    <figure aria-label="First-try accuracy per day, last 4 weeks" className="flex flex-1 flex-col">
      <SwapView {...SWAP} chart="min-h-40" other={<DataTable head={['Day', 'First-try accuracy', 'Answers']} rows={withData.map((d) => [d.label, pct(d.accuracy!), d.answers])} headClass="bg-[#2058bc]" />}>
        <div className="h-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
              <XAxis dataKey="label" ticks={data.length ? [data[0].label, data[data.length - 1].label] : []} interval={0} tick={<EndTick />} tickLine={false} axisLine={false} />
              <YAxis domain={[0, 1]} hide />
              <ReferenceLine y={0.8} stroke="#fff" strokeOpacity={0.7} strokeDasharray="5 5" label={{ value: '80%', position: 'insideTopLeft', ...white }} />
              <Tooltip
                cursor={{ stroke: '#fff', strokeOpacity: 0.4 }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as DayPoint | undefined;
                  if (!active || !p) return null;
                  return (
                    <TooltipBox title={p.label}>{p.accuracy === null ? 'No answers' : `${pct(p.accuracy)} first try (${p.answers} answers)`}</TooltipBox>
                  );
                }}
              />
              <Line type="linear" dataKey="accuracy" stroke="#fff" strokeWidth={3} dot={{ r: 4, fill: '#fff', stroke: '#fff' }} activeDot={{ r: 6, fill: '#fff' }} connectNulls isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </SwapView>
    </figure>
  );
}

/** The first and last date under the trend, kept inside the box. */
function EndTick({ x, y, index, payload }: { x?: number; y?: number; index?: number; payload?: { value: string } }) {
  return (
    <text x={x} y={(y ?? 0) + 14} textAnchor={index === 0 ? 'start' : 'end'} fill="#fff" fontSize={14}>
      {payload?.value}
    </text>
  );
}

/** Dashboard: learning sessions per day, Monday to Sunday of this week. */
export function SessionsPerDayChart({ data }: { data: Array<{ day: string; sessions: number }> }) {
  return (
    <figure aria-label="Learning sessions per day this week" className="flex flex-1 flex-col">
      <SwapView {...SWAP} chart="min-h-52" other={<DataTable head={['Day', 'Sessions']} rows={data.map((d) => [d.day, d.sessions])} />}>
        <div className="h-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 22, right: 0, bottom: 0, left: 0 }}>
              <XAxis dataKey="day" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} interval={0} />
              <YAxis domain={[0, (max: number) => Math.max(1, max)]} hide />
              <Tooltip
                cursor={{ fill: '#edf0f5' }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as { day: string; sessions: number } | undefined;
                  if (!active || !p) return null;
                  return <TooltipBox title={p.day}>{p.sessions === 1 ? '1 session' : `${p.sessions} sessions`}</TooltipBox>;
                }}
              />
              <Bar dataKey="sessions" fill={BAR} radius={[8, 8, 3, 3]} maxBarSize={38} isAnimationActive={false}>
                <LabelList dataKey="sessions" position="top" formatter={(v: unknown) => (v ? String(v) : '')} fill="#161b26" fontSize={15} fontWeight={600} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SwapView>
    </figure>
  );
}

export interface SessionPoint {
  id: string;
  label: string;
  unit: string;
  accuracy: number;
  firstTry: number;
  answered: number;
}

/** Student page: first-try accuracy of each session, oldest to newest, with the mastery threshold. */
export function SessionAccuracyChart({ data, threshold }: { data: SessionPoint[]; threshold: number }) {
  return (
    <figure aria-label="First-try accuracy per session" className="flex flex-1 flex-col">
      <p className="mb-2 text-xs font-medium text-ok">Dashed line: {pct(threshold)} mastery</p>
      <SwapView {...SWAP} chart="min-h-52" other={<DataTable head={['Session', 'Unit', 'First try']} rows={data.map((d) => [d.label, d.unit, `${d.firstTry} of ${d.answered} (${pct(d.accuracy)})`])} />}>
        <div className="h-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
              {/* Two sessions on one day are two bars, so the bars go by id. */}
              <XAxis dataKey="id" tickFormatter={(id: string) => data.find((d) => d.id === id)?.label ?? ''} tick={axisTick} tickLine={false} axisLine={{ stroke: GRID }} />
              <YAxis domain={[0, 1]} hide />
              <Tooltip
                cursor={{ fill: '#edf0f5' }}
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
              {/* A session with nothing right still shows a thin bar. */}
              <Bar dataKey="accuracy" radius={[6, 6, 0, 0]} maxBarSize={60} minPointSize={3} isAnimationActive={false}>
                {data.map((d) => (
                  <Cell key={d.id} fill={d.accuracy >= threshold ? REACHED : BAR} />
                ))}
              </Bar>
              <ReferenceLine y={threshold} stroke={REACHED} strokeWidth={2} strokeDasharray="6 5" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SwapView>
    </figure>
  );
}
