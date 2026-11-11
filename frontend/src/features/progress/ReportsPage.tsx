/**
 * Reports: one row per student for a chosen period (last 7 days, last 30
 * days, all time), ready to print or save as PDF from the browser
 * (sidebar and top bar are hidden when printing). Uses the same per-student
 * report as the student page (GET /api/students/:id/progress?days=N).
 * Exportable PDF/CSV files stay future work (Proposal Section 6).
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { markRefreshFailed, markRefreshed } from '../../services/staffLive';
import { StaffLayout } from '../../components/StaffLayout';
import { ChildAvatar } from '../../components/ChildAvatar';
import { Segmented, buttonClass } from '../../components/staffUi';
import type { StudentSummary } from '../profile/studentTypes';
import type { ProgressReport } from './progressTypes';
import { pct, seconds, sortWords } from './progressFormat';

type Period = 7 | 30 | 0;
const PERIOD_NAME: Record<Period, string> = { 7: 'Last 7 days', 30: 'Last 30 days', 0: 'All time' };

export function ReportsPage() {
  const [period, setPeriod] = useState<Period>(7);
  const [rows, setRows] = useState<Array<{ student: StudentSummary; report: ProgressReport | null }> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    (async () => {
      try {
        const students = await api.get<StudentSummary[]>('/students');
        const reports = await Promise.all(
          students.map((s) => api.get<ProgressReport>(`/students/${s.id}/progress${period ? `?days=${period}` : ''}`).catch(() => null)),
        );
        if (!current) return;
        setRows(students.map((student, i) => ({ student, report: reports[i] })));
        setError(null);
        markRefreshed();
      } catch (e) {
        if (!current) return;
        setError((e as Error).message);
        markRefreshFailed();
      }
    })();
    return () => {
      current = false;
    };
  }, [period]);

  const printed = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  return (
    <StaffLayout
      title="Reports"
      subtitle={`${PERIOD_NAME[period]} · progress per student`}
      actions={
        <button type="button" className={buttonClass.secondary} onClick={() => window.print()}>
          Print / save as PDF
        </button>
      }
    >
      <div className="no-print mb-4">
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
      </div>
      {/* Only on paper: what the report is. */}
      <h2 className="mb-4 hidden text-xl font-semibold print:block">
        EchoLink progress report · {PERIOD_NAME[period]} · printed {printed}
      </h2>

      {/* Above the table, so it never moves when the rows arrive. */}
      <p className="mb-3 text-xs text-calm-muted">
        First-try accuracy: answers right on the first tap (answers after a hint don't count). “Needs most practice”: words below the child's mastery threshold.
      </p>
      {error && !rows && <p className="text-sm text-calm-muted">{error}</p>}

      {/* A table; stacked cards on a phone (theme.css .stack-table). */}
      <div className="table-wrap rounded-tile border border-calm-line bg-calm-surface shadow-soft">
        <table className="stack-table w-full min-w-[38rem] text-left text-sm">
          <thead className="bg-calm-bg text-xs text-calm-muted uppercase">
            <tr>
              <th className="px-3 py-2 font-semibold">Student</th>
              <th className="px-3 py-2 text-right font-semibold">Sessions</th>
              <th className="px-3 py-2 text-right font-semibold">First-try accuracy</th>
              <th className="px-3 py-2 text-right font-semibold">Needed a hint</th>
              <th className="px-3 py-2 text-right font-semibold">Median response</th>
              <th className="px-3 py-2 text-right font-semibold">Sentences</th>
              <th className="w-40 px-3 py-2 font-semibold">Needs most practice</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {rows?.map(({ student, report }) => {
              const s = report?.summary;
              const practise = report ? sortWords(report.words, 'attention').filter((w) => (w.accuracy ?? 1) < report.masteryThreshold).slice(0, 3) : [];
              return (
                <tr key={student.id} className="border-t border-calm-line align-top">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <ChildAvatar id={student.id} avatarUrl={student.avatarUrl} animal={student.avatarAnimal} className="h-8 w-8" />
                      <Link to={`/teacher/students/${student.id}`} className="inline-block min-w-6 py-1 font-medium hover:underline">
                        {student.name}
                      </Link>
                    </div>
                  </td>
                  <td data-label="Sessions" className="px-3 py-3 text-right">
                    {s ? s.sessions : '–'}
                    {s && s.sessions > 0 && <span className="block text-xs text-calm-muted">{s.completedSessions} finished</span>}
                  </td>
                  <td data-label="First-try accuracy" className="px-3 py-3 text-right">
                    {pct(s?.accuracy ?? null)}
                    {s && s.answers > 0 && <span className="block text-xs text-calm-muted">{s.firstTryCorrect} of {s.answers}</span>}
                  </td>
                  <td data-label="Needed a hint" className="px-3 py-3 text-right">{s && s.answers > 0 ? pct(s.hinted / s.answers) : '–'}</td>
                  <td data-label="Median response" className="px-3 py-3 text-right">{seconds(s?.medianResponseMs ?? null)}</td>
                  <td data-label="Sentences" className="px-3 py-3 text-right">
                    {s ? s.sentences : '–'}
                    {s && s.sentences > 0 && <span className="block text-xs text-calm-muted">{s.multiWordSentences} with 2+ words</span>}
                  </td>
                  <td data-label="Needs most practice" className="px-3 py-3">
                    {practise.length ? practise.map((w) => `${w.label} (${pct(w.accuracy)})`).join(', ') : <span className="text-calm-muted">–</span>}
                  </td>
                </tr>
              );
            })}
            {!rows && !error && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-calm-muted">
                  Loading…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </StaffLayout>
  );
}
