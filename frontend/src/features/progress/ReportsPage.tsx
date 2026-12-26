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
import { Segmented, boxClass, buttonClass, tableClass } from '../../components/staffUi';
import type { StudentSummary } from '../profile/studentTypes';
import { Meter } from './Meter';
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
      subtitle="One row for each student, ready to print"
      actions={
        <button type="button" className={buttonClass.secondary} onClick={() => window.print()}>
          Print or save PDF
        </button>
      }
    >
      <div className="no-print">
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
      <h2 className="hidden text-xl font-semibold print:block">
        EchoLink progress report · {PERIOD_NAME[period]} · printed {printed}
      </h2>

      {error && !rows && <p className="text-calm-muted">{error}</p>}

      {/* A table; stacked cards on a phone (theme.css .stack-table). */}
      <div className={`${boxClass} overflow-hidden`}>
        <div className="table-wrap">
          <table className="stack-table w-full min-w-[42rem] text-left">
            <thead className={tableClass.head}>
              <tr>
                {['Student', 'Sessions', 'First-try accuracy', 'Used a hint', 'Usual time', 'Sentences', 'Needs practice'].map((h) => (
                  <th key={h} className={`${tableClass.th} ${h === 'First-try accuracy' ? 'w-[22%]' : h === 'Needs practice' ? 'w-[22%]' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows?.map(({ student, report }) => {
                const s = report?.summary;
                const practise = report ? sortWords(report.words, 'attention').filter((w) => (w.accuracy ?? 1) < report.masteryThreshold).slice(0, 3) : [];
                return (
                  <tr key={student.id} className={tableClass.row}>
                    <td className={tableClass.td}>
                      <div className="flex items-center gap-3">
                        <ChildAvatar id={student.id} avatarUrl={student.avatarUrl} animal={student.avatarAnimal} className="size-9.5" />
                        <Link to={`/teacher/students/${student.id}`} className="inline-flex min-h-11 min-w-6 items-center font-semibold text-accent-strong hover:underline">
                          {student.name}
                        </Link>
                      </div>
                    </td>
                    <td data-label="Sessions" className={tableClass.td}>
                      <span>
                        {s ? s.sessions : '–'}
                        {s && s.sessions > 0 && <span className="block text-xs text-calm-muted">{s.completedSessions} finished</span>}
                      </span>
                    </td>
                    <td data-label="First-try accuracy" className={tableClass.td}>
                      <div className="flex w-full max-w-60 items-center gap-2.5">
                        {s && s.accuracy !== null && <Meter value={s.accuracy} target={report?.masteryThreshold} title={`${s.firstTryCorrect} of ${s.answers} right on the first try`} />}
                        <span className="ml-auto w-11 shrink-0 text-right font-semibold">{pct(s?.accuracy ?? null)}</span>
                      </div>
                      {s && s.answers > 0 && <span className="block text-xs whitespace-nowrap text-calm-muted">{s.firstTryCorrect} of {s.answers}</span>}
                    </td>
                    <td data-label="Used a hint" className={tableClass.td}>{s && s.answers > 0 ? pct(s.hinted / s.answers) : '–'}</td>
                    <td data-label="Usual time" className={tableClass.td}>{seconds(s?.medianResponseMs ?? null)}</td>
                    <td data-label="Sentences" className={tableClass.td}>
                      <span>
                        {s ? s.sentences : '–'}
                        {s && s.sentences > 0 && <span className="block text-xs text-calm-muted">{s.multiWordSentences} with 2+ words</span>}
                      </span>
                    </td>
                    <td data-label="Needs practice" className={tableClass.td}>
                      {practise.length ? practise.map((w) => `${w.label} (${pct(w.accuracy)})`).join(', ') : <span className="text-calm-muted">–</span>}
                    </td>
                  </tr>
                );
              })}
              {!rows && !error && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-calm-muted">
                    Loading…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-calm-muted">
        First-try accuracy counts only answers that were right on the first tap. “Needs practice”: the weakest words below the child's mastery level. Usual time: from the end of the question to the first tap.
      </p>
    </StaffLayout>
  );
}
