/**
 * Progress Tracking & Reports (Proposal Module 8) for one child:
 *   - first-try accuracy per session, with the headline numbers beside it
 *   - accuracy per word (hints and response time in its table), and per unit
 *   - Talk: the sentences spoken most, most-used cards and the sentence log
 *   - recent sessions
 *
 * The numbers are computed on the server (progressReport.ts); this screen
 * only formats them. "–" means no data yet (never shown as 0%).
 */
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../../services/apiClient';
import { Panel, Segmented, boxClass, headingClass, tableClass } from '../../components/staffUi';
import { markRefreshed } from '../../services/staffLive';
import { SessionAccuracyChart, type SessionPoint } from './charts';
import { Meter } from './Meter';
import { dateTime, pct, seconds, sortWords, topSentences, type WordSort } from './progressFormat';
import type { ProgressReport as Report } from './progressTypes';

type Period = 7 | 30 | 0; // 0 = all time
const POLL_MS = 15_000;
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function ProgressReport({ studentId, studentName }: { studentId: string; studentName: string }) {
  const [period, setPeriod] = useState<Period>(30);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<WordSort>('attention');

  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  // Load now, then every 15 s and when the window gets focus: records a
  // tablet uploads after being offline (Section 5, step 6) appear by themselves.
  useEffect(() => {
    let current = true;
    const load = () =>
      api
        .get<Report>(`/students/${studentId}/progress${period ? `?days=${period}` : ''}`)
        .then((r) => {
          if (!current) return;
          setReport(r);
          setError(null);
          setUpdatedAt(new Date());
          markRefreshed(r.sessions[0]?.startedAt);
        })
        .catch((e: Error) => current && setError(e.message));
    void load();
    const timer = window.setInterval(() => void load(), POLL_MS);
    window.addEventListener('focus', load);
    return () => {
      current = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [studentId, period]);

  if (error && !report) return <p className="text-calm-muted">{error}</p>;
  if (!report) return <p className="text-calm-muted">Loading…</p>;

  const s = report.summary;
  const threshold = report.masteryThreshold;
  const maxUse = Math.max(1, ...report.aac.topCards.map((c) => c.count));
  const words = sortWords(report.words, sort);
  const stats = [
    { label: 'Sessions', value: String(s.sessions), detail: `${s.completedSessions} finished` },
    { label: 'Used a hint', value: s.answers ? pct(s.hinted / s.answers) : '–', detail: s.answers ? `${s.hinted} of ${s.answers} answers` : 'no answers yet' },
    { label: 'Usual time to answer', value: seconds(s.medianResponseMs), detail: 'after the question ends' },
    { label: 'Sentences in Talk', value: String(s.sentences), detail: `${s.multiWordSentences} with 2+ words` },
    { label: 'Stars', value: String(s.stars), detail: 'earned in this period' },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Period"
          value={period}
          options={[
            { value: 7, label: 'Last 7 days' },
            { value: 30, label: 'Last 30 days' },
            { value: 0, label: 'All time' },
          ]}
          onChange={setPeriod}
        />
        <p className="text-xs text-calm-muted" role="status">
          {error ? `Could not refresh (${error}); showing the last figures.` : updatedAt && `Updates automatically · last ${timeFmt.format(updatedAt)}`}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
        <Panel
          title="First-try accuracy"
          description="Each bar is one session, oldest to newest"
          actions={
            <p className="text-right">
              <span className="block text-[2.375rem] leading-none font-semibold tracking-[-0.03em]">{pct(s.accuracy)}</span>
              <span className="text-xs text-calm-muted">
                {s.firstTryCorrect} of {s.answers} answers
              </span>
            </p>
          }
        >
          {report.sessions.length === 0 ? <Empty>No sessions in this period yet.</Empty> : <SessionAccuracyChart threshold={threshold} data={sessionPoints(report)} />}
        </Panel>
        <dl className={`${boxClass} flex flex-col divide-y divide-calm-line px-5.5 py-1.5`}>
          {stats.map((x) => (
            <div key={x.label} className="flex flex-1 items-center justify-between gap-3 py-2.5">
              <dt className="text-calm-muted">
                {x.label}
                <span className="block text-xs">{x.detail}</span>
              </dt>
              <dd className="text-[1.375rem] font-semibold tracking-[-0.02em] whitespace-nowrap">{x.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-2">
        <Panel
          title="Words"
          description="Right on the first tap"
          actions={
            <Segmented
              label="Order"
              value={sort}
              options={[
                { value: 'attention', label: 'Weakest first' },
                { value: 'unit', label: 'By unit' },
              ]}
              onChange={setSort}
            />
          }
        >
          {words.length === 0 ? (
            <Empty>No answers in this period yet.</Empty>
          ) : (
            <>
              <ul className="flex flex-col gap-4">
                {words.map((w) => (
                  <li key={w.cardId} className="flex items-center gap-3">
                    {w.imageUrl ? <img src={w.imageUrl} alt="" className="size-8.5 shrink-0 object-contain" /> : <span className="size-8.5 shrink-0" />}
                    <div className="w-28 shrink-0 leading-tight max-sm:w-20">
                      <p className="truncate font-semibold">{w.label}</p>
                      {(w.onBoard || w.pendingSuggestion) && <p className="text-xs text-calm-muted">{w.onBoard ? 'on the board' : 'waiting for you'}</p>}
                    </div>
                    <Meter value={w.accuracy ?? 0} target={threshold} tick title={`${w.label}: ${w.firstTryCorrect} of ${w.answers} right on the first try (${pct(w.accuracy)})`} />
                    <span className="w-11 shrink-0 text-right font-semibold tabular-nums">{pct(w.accuracy)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-calm-muted">
                The dark line is {studentName}'s mastery level, {pct(threshold)}. Answers after a hint don't count. Level 1 answers are shown here, but never suggest a word for the board.
              </p>
              <details className="mt-2">
                <summary className="cursor-pointer py-1 text-xs text-calm-muted">Show as table, with hints and time</summary>
                <div className="overflow-x-auto">
                  <table className="mt-1 w-full min-w-[30rem] text-left text-xs tabular-nums">
                    <thead className={tableClass.head}>
                      <tr>
                        {['Word', 'Right first try', 'Hints', 'Usual time', 'Last practised'].map((h) => (
                          <th key={h} className="px-2 py-2 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {words.map((w) => (
                        <tr key={w.cardId} className={tableClass.row}>
                          <td className="px-2 py-2">
                            {w.label} <span className="text-calm-muted">{w.unitName}</span>
                          </td>
                          <td className="px-2 py-2">
                            {w.firstTryCorrect} of {w.answers}
                          </td>
                          <td className="px-2 py-2" title={`${w.strongHints} needed the strong hint (other cards fade, correct card glows)`}>
                            {w.hinted}
                          </td>
                          <td className="px-2 py-2">{seconds(w.medianResponseMs)}</td>
                          <td className="px-2 py-2">{dateTime(w.lastPractisedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          )}
        </Panel>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="In Talk" description={`Sentences ${studentName} built and spoke most`}>
            {report.aac.sentences.length === 0 ? (
              <Empty>No sentences in this period yet.</Empty>
            ) : (
              <>
                <ul className="flex flex-col gap-3">
                  {topSentences(report.aac.sentences).map((x) => (
                    <li key={x.text} className="flex gap-3">
                      <span className="min-w-0 flex-1 font-medium">{x.text}</span>
                      <span className="font-semibold tabular-nums">{x.count}</span>
                    </li>
                  ))}
                </ul>
                <h3 className="mt-5 mb-3 text-xs text-calm-muted">Most used cards</h3>
                <ul className="flex flex-col gap-3">
                  {report.aac.topCards.map((c) => (
                    <li key={c.cardId} className="flex items-center gap-3">
                      {c.imageUrl ? <img src={c.imageUrl} alt="" className="size-8.5 shrink-0 object-contain" /> : <span className="size-8.5 shrink-0" />}
                      <span className="w-28 shrink-0 truncate font-medium max-sm:w-20">{c.label}</span>
                      <Meter value={c.count} max={maxUse} title={`${c.label}: used in ${c.count} sentences`} />
                      <span className="w-8 shrink-0 text-right font-semibold tabular-nums">{c.count}</span>
                    </li>
                  ))}
                </ul>
                <details className="mt-4">
                  <summary className="cursor-pointer py-1 text-xs text-calm-muted">Show every sentence</summary>
                  <ul className="mt-1 max-h-80 divide-y divide-track overflow-y-auto text-xs">
                    {report.aac.sentences.map((x) => (
                      <li key={x.id} className="flex flex-wrap items-baseline gap-x-3 py-2">
                        <span className="w-full shrink-0 text-calm-muted tabular-nums sm:w-36">{dateTime(x.createdAt)}</span>
                        <span className="min-w-0 flex-1">{x.text}</span>
                        <span className="text-calm-muted">{x.words === 1 ? '1 word' : `${x.words} words`}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              </>
            )}
          </Panel>

          {report.units.length > 0 && (
            <Panel title="Units" description="Right on the first tap">
              <ul className="flex flex-col gap-4">
                {report.units.map((u) => (
                  <li key={u.unitId} className="flex items-center gap-3" title={`${u.hinted} hints, usual time ${seconds(u.medianResponseMs)}`}>
                    <div className="w-40 shrink-0 leading-tight max-sm:w-20">
                      <p className="truncate font-semibold">{u.name}</p>
                      <p className="text-xs text-calm-muted">
                        {u.hinted} hints · {seconds(u.medianResponseMs)}
                      </p>
                    </div>
                    <Meter value={u.accuracy ?? 0} target={threshold} tick title={`${u.name}: ${u.firstTryCorrect} of ${u.answers} right on the first try`} />
                    <span className="w-11 shrink-0 text-right font-semibold tabular-nums">{pct(u.accuracy)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>

      <section className={`${boxClass} overflow-hidden`}>
        <h2 className={`${headingClass} px-5.5 pt-4.5 pb-3.5`}>Recent sessions</h2>
        {report.sessions.length === 0 ? (
          <div className="border-t border-calm-line px-5.5">
            <Empty>No sessions in this period yet.</Empty>
          </div>
        ) : (
          <div className="table-wrap border-t border-calm-line">
            <table className="stack-table w-full min-w-[32rem] text-left tabular-nums">
              <thead className={tableClass.head}>
                <tr>
                  {['When', 'Unit', 'Right first try', 'Stars', 'Status'].map((h) => (
                    <th key={h} className={tableClass.th}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.sessions.map((x) => (
                  <tr key={x.id} className={tableClass.row}>
                    <td className={tableClass.td}>{dateTime(x.startedAt)}</td>
                    <td data-label="Unit" className={tableClass.td}>{x.unitName}</td>
                    <td data-label="Right first try" className={tableClass.td}>
                      {x.firstTryCorrect} of {x.questionCount}
                    </td>
                    <td data-label="Stars" className={tableClass.td}>{x.stars}</td>
                    <td data-label="Status" className={tableClass.td}>{x.completed ? 'Finished' : `Stopped after ${x.answered} of ${x.questionCount}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

const sessionLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/** Chart points: answered sessions, oldest first (the report lists newest first). */
function sessionPoints(report: Report): SessionPoint[] {
  return [...report.sessions]
    .filter((x) => x.answered > 0)
    .reverse()
    .map((x) => ({ id: x.id, label: sessionLabel.format(new Date(x.startedAt)), unit: x.unitName, accuracy: x.firstTryCorrect / x.answered, firstTry: x.firstTryCorrect, answered: x.answered }));
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-4 text-calm-muted">{children}</p>;
}
