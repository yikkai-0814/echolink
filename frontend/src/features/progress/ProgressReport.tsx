/**
 * Progress Tracking & Reports (Proposal Module 8) for one child:
 *   - headline numbers (accuracy, sessions, hints, response time, sentences)
 *   - accuracy, hints and response time per word, and per unit
 *   - recent learning sessions
 *   - AAC usage: most-used cards and the sentence log
 *
 * The numbers are computed on the server (progressReport.ts); this screen
 * only formats them. "–" means no data yet (never shown as 0%).
 */
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../../services/apiClient';
import { Panel, Segmented, StatCard } from '../../components/staffUi';
import { markRefreshed } from '../../services/staffLive';
import { SessionAccuracyChart, type SessionPoint } from './charts';
import { StarIcon } from '../../components/icons';
import { Meter } from './Meter';
import { dateTime, pct, seconds, sortWords, type WordSort } from './progressFormat';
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

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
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
        <div className="text-right text-sm text-calm-muted">
          <p className="flex items-center justify-end gap-1">
            <StarIcon className="h-5 w-5 text-calm-star" /> {s.stars} stars earned in this period
          </p>
          <p className="text-xs" role="status">
            {error ? `Could not refresh (${error}); showing the last figures.` : updatedAt && `Updates automatically · last ${timeFmt.format(updatedAt)}`}
          </p>
        </div>
      </div>

      {/* Headline numbers */}
      <ul className="mb-6 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr))]">
        <li><StatCard label="First-try accuracy" value={pct(s.accuracy)} detail={`${s.firstTryCorrect} of ${s.answers} answers`} /></li>
        <li><StatCard label="Learning sessions" value={String(s.sessions)} detail={`${s.completedSessions} finished`} /></li>
        <li><StatCard label="Needed a hint" value={String(s.hinted)} detail={s.answers ? `${pct(s.hinted / s.answers)} of answers` : 'no answers yet'} /></li>
        <li><StatCard label="Median response" value={seconds(s.medianResponseMs)} detail="end of prompt → first tap" /></li>
        <li><StatCard label="Sentences spoken" value={String(s.sentences)} detail={`${s.multiWordSentences} with 2+ words`} /></li>
      </ul>

      <Panel title="First-try accuracy per session" description={`Oldest to newest. The line marks ${studentName}'s mastery threshold. Hover a point for details.`}>
        {report.sessions.length === 0 ? (
          <Empty>No sessions in this period yet.</Empty>
        ) : (
          <SessionAccuracyChart threshold={threshold} data={sessionPoints(report)} />
        )}
      </Panel>

      <Panel
        title="Accuracy per word"
        description={
          <>
            First-try accuracy: answers right on the first tap (answers after a hint don't count). Level 1 answers are
            included here, but they never suggest a word for the board. The dark tick marks {studentName}'s mastery
            threshold ({pct(threshold)}). Hover a bar for details.
          </>
        }
        actions={
          <Segmented
            label="Order"
            value={sort}
            options={[
              { value: 'attention', label: 'Needs practice first' },
              { value: 'unit', label: 'By unit' },
            ]}
            onChange={setSort}
          />
        }
      >
        {report.words.length === 0 ? (
          <Empty>No answers in this period yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="stack-table w-full min-w-[42rem] text-left">
              <thead className="text-sm text-calm-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">Word</th>
                  <th className="w-[34%] py-2 pr-3 font-medium">First-try accuracy</th>
                  <th className="py-2 pr-3 text-right font-medium">Hints</th>
                  <th className="py-2 pr-3 text-right font-medium">Median response</th>
                  <th className="py-2 font-medium">Last practised</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {sortWords(report.words, sort).map((w) => (
                  <tr key={w.cardId} className="border-t border-calm-line">
                    <td className="py-2 pr-3">
                      <div className="flex items-center gap-3">
                        {w.imageUrl && <img src={w.imageUrl} alt="" className="h-10 w-10 rounded-lg bg-calm-bg object-contain p-0.5" />}
                        <div>
                          <p className="font-medium">{w.label}</p>
                          <p className="text-xs text-calm-muted">
                            {w.unitName}
                            {w.onBoard && ' · on board'}
                            {w.pendingSuggestion && ' · waiting for approval'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td data-label="First-try accuracy" className="py-2 pr-3">
                      <div className="flex items-center gap-3">
                        <Meter
                          value={w.accuracy ?? 0}
                          target={threshold}
                          title={`${w.label}: ${w.firstTryCorrect} of ${w.answers} right on the first try (${pct(w.accuracy)})`}
                        />
                        <span className="shrink-0 text-sm whitespace-nowrap sm:w-24">
                          {pct(w.accuracy)} <span className="text-calm-muted">({w.firstTryCorrect}/{w.answers})</span>
                        </span>
                      </div>
                    </td>
                    <td data-label="Hints" className="py-2 pr-3 text-right" title={`${w.strongHints} needed the strong hint (other cards fade, correct card glows)`}>
                      {w.hinted}
                    </td>
                    <td data-label="Median response" className="py-2 pr-3 text-right">{seconds(w.medianResponseMs)}</td>
                    <td data-label="Last practised" className="py-2 text-sm text-calm-muted">{dateTime(w.lastPractisedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {report.units.length > 0 && (
        <Panel title="Accuracy per unit">
          <ul className="space-y-3">
            {report.units.map((u) => (
              <li key={u.unitId} className="grid grid-cols-[minmax(5rem,10rem)_1fr] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(6rem,10rem)_1fr_auto]">
                <span className="font-medium">{u.name}</span>
                <Meter value={u.accuracy ?? 0} target={threshold} title={`${u.name}: ${u.firstTryCorrect} of ${u.answers} right on the first try`} />
                <span className="col-span-2 text-sm tabular-nums sm:col-span-1 sm:w-36">
                  {pct(u.accuracy)} <span className="text-calm-muted">· {u.hinted} hints · {seconds(u.medianResponseMs)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Recent learning sessions">
        {report.sessions.length === 0 ? (
          <Empty>No sessions in this period yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table className="stack-table w-full min-w-[32rem] text-left tabular-nums">
              <thead className="text-sm text-calm-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">When</th>
                  <th className="py-2 pr-3 font-medium">Unit</th>
                  <th className="py-2 pr-3 text-right font-medium">Right first try</th>
                  <th className="py-2 pr-3 text-right font-medium">Stars</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {report.sessions.map((x) => (
                  <tr key={x.id} className="border-t border-calm-line">
                    <td className="py-2 pr-3">{dateTime(x.startedAt)}</td>
                    <td data-label="Unit" className="py-2 pr-3">{x.unitName}</td>
                    <td data-label="Right first try" className="py-2 pr-3 text-right">
                      {x.firstTryCorrect} of {x.questionCount}
                    </td>
                    <td data-label="Stars" className="py-2 pr-3 text-right">{x.stars}</td>
                    <td data-label="Status" className="py-2 text-sm">{x.completed ? 'Finished' : `Stopped after ${x.answered} of ${x.questionCount}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Communication board use" description="Sentences spoken from the sentence strip on the Talk board.">
        {report.aac.sentences.length === 0 ? (
          <Empty>No sentences in this period yet.</Empty>
        ) : (
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h3 className="mb-3 font-semibold">Most-used cards</h3>
              <ul className="space-y-3">
                {report.aac.topCards.map((c) => (
                  <li key={c.cardId} className="grid grid-cols-[2.5rem_minmax(4rem,8rem)_1fr_2rem] items-center gap-2 sm:gap-3">
                    {c.imageUrl ? <img src={c.imageUrl} alt="" className="h-10 w-10 rounded-lg bg-calm-bg object-contain p-0.5" /> : <span />}
                    <span className="truncate">{c.label}</span>
                    <Meter value={c.count} max={maxUse} title={`${c.label}: used in ${c.count} sentences`} />
                    <span className="text-right tabular-nums">{c.count}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-3 font-semibold">Sentence log</h3>
              <ul className="max-h-80 divide-y divide-calm-line overflow-y-auto rounded-xl border border-calm-line">
                {report.aac.sentences.map((x) => (
                  <li key={x.id} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2">
                    <span className="w-full shrink-0 text-sm text-calm-muted tabular-nums sm:w-36">{dateTime(x.createdAt)}</span>
                    <span className="min-w-0 flex-1">“{x.text}”</span>
                    <span className="text-xs text-calm-muted">{x.words === 1 ? '1 word' : `${x.words} words`}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}

const sessionLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });

/** Chart points: answered sessions, oldest first (the report lists newest first). */
function sessionPoints(report: Report): SessionPoint[] {
  return [...report.sessions]
    .filter((x) => x.answered > 0)
    .reverse()
    .map((x) => ({ label: sessionLabel.format(new Date(x.startedAt)), unit: x.unitName, accuracy: x.firstTryCorrect / x.answered, firstTry: x.firstTryCorrect, answered: x.answered }));
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-calm-line px-4 py-6 text-calm-muted">{children}</p>;
}
