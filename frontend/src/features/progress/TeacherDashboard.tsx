/**
 * Teacher Dashboard, for the teacher's own students (an admin sees all; the
 * backend does the filtering):
 *   1. words and levels waiting for approval, next to this week's first-try accuracy
 *      with its trend over 4 weeks
 *   2. sessions per day (this week), sentences spoken in Talk, recent activity
 * Everything refreshes every 15 s (useClassOverview, ApprovalQueue).
 */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { StaffLayout } from '../../components/StaffLayout';
import { ChildAvatar } from '../../components/ChildAvatar';
import { greetingFor } from '../../components/greeting';
import { boxClass, headingClass } from '../../components/staffUi';
import { timeAgo } from '../../services/staffLive';
import { ApprovalQueue } from '../mastery/ApprovalQueue';
import { AccuracyTrendChart, SessionsPerDayChart } from './charts';
import { activityFeed, dailyAccuracy, sessionsPerDay, topWords, weekSummary } from './classOverview';
import { useClassOverview } from './useClassOverview';
import { pct } from './progressFormat';

const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export function TeacherDashboard() {
  const { user } = useAuth();
  const { rows, error, reload } = useClassOverview();
  const now = new Date();

  const summary = rows ? weekSummary(rows, now) : null;
  const trend = rows ? dailyAccuracy(rows, now, 28) : [];
  const perDay = rows ? sessionsPerDay(rows, now) : [];
  const words = rows ? topWords(rows) : [];
  const feed = rows ? activityFeed(rows, 10) : [];
  const students = summary && `, ${summary.students} ${summary.students === 1 ? 'student' : 'students'}`;

  return (
    <StaffLayout
      title={`${greetingFor(now.getHours())}, ${user?.name ?? ''}`}
      subtitle={
        <>
          {dayFmt.format(now)}
          {students}
        </>
      }
    >
      {error && !rows && <p className="text-calm-muted">{error}</p>}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
        <ApprovalQueue onDecided={() => void reload()} />

        <section className="flex flex-col gap-1.5 rounded-tile bg-[#2058bc] px-5.5 py-5 text-white">
          <h2 className={headingClass}>First-try accuracy</h2>
          <p className="flex flex-wrap items-baseline gap-x-2.5">
            <span className="text-[2.875rem] leading-tight font-semibold tracking-[-0.035em]">{summary ? pct(summary.accuracyThisWeek) : '–'}</span>
            <span>{summary?.answersThisWeek ? `this week, ${summary.answersThisWeek} answers` : 'no answers this week yet'}</span>
          </p>
          <div className="flex flex-1 flex-col pt-2.5">
            <AccuracyTrendChart data={trend} />
          </div>
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Box title="Sessions" thisWeek={summary?.sessionsThisWeek ?? '–'}>
          <div className="flex flex-1 flex-col">
            <SessionsPerDayChart data={perDay} />
          </div>
        </Box>

        <Box title="Sentences in Talk" thisWeek={summary?.sentencesThisWeek ?? '–'}>
          <div className="flex flex-col gap-2.75">
            <p className="text-xs text-calm-muted">Most used words so far</p>
            {rows && words.length === 0 && <p>No sentences yet.</p>}
            {words.map((w) => (
              <p key={w.cardId} className="flex items-center gap-3">
                {w.imageUrl ? <img src={w.imageUrl} alt="" className="size-8.5 shrink-0 object-contain" /> : <span className="size-8.5" />}
                <span className="min-w-0 flex-1 truncate font-medium">{w.label}</span>
                <span className="font-semibold tabular-nums">{w.count}</span>
              </p>
            ))}
          </div>
        </Box>

        <Box title="Recent activity" className="sm:max-xl:col-span-2">
          {rows && feed.length === 0 && <p className="text-calm-muted">No sessions or sentences yet.</p>}
          {/* About five are in view; the rest scroll. */}
          <ol className="-mr-2 flex max-h-72 flex-col gap-4 overflow-y-auto pr-2">
            {feed.map((a) => (
              <li key={a.id} className="flex items-center gap-3.25">
                <ChildAvatar id={a.student.id} avatarUrl={a.student.avatarUrl} animal={a.student.avatarAnimal} className="size-10" />
                <div className="min-w-0 flex-1">
                  <Link to={`/teacher/students/${a.student.id}`} className="block min-h-6 leading-snug font-medium hover:underline">
                    {a.text}
                  </Link>
                  <p className="text-calm-muted">
                    {a.area}, {timeAgo(a.at)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Box>
      </div>
    </StaffLayout>
  );
}

/** A box with a title and, given `thisWeek`, a big number (– while loading). */
function Box({ title, thisWeek, className = '', children }: { title: string; thisWeek?: number | '–'; className?: string; children: ReactNode }) {
  return (
    <section className={`${boxClass} flex min-w-0 flex-col gap-3.5 px-5.5 py-5 ${className}`}>
      <div>
        <h2 className={headingClass}>{title}</h2>
        {thisWeek !== undefined && (
          <p className="flex items-baseline gap-2.25">
            <span className="text-4xl leading-tight font-semibold tracking-[-0.03em]">{thisWeek}</span>
            <span className="text-calm-muted">this week</span>
          </p>
        )}
      </div>
      {children}
    </section>
  );
}
