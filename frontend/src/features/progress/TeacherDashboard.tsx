/**
 * Teacher Dashboard (SaaS style), for the teacher's own students (an admin
 * sees all; the backend does the filtering):
 *   1. summary cards: students, sessions this week, average first-try
 *      accuracy this week, pending approvals, sentences spoken this week
 *   2. charts: first-try accuracy per day (4 weeks), sessions per day (this week)
 *   3. mastery approval queue (rich cards) + recent activity feed
 * Everything refreshes every 15 s (useClassOverview, ApprovalQueue).
 */
import { Link } from 'react-router-dom';
import { StaffLayout } from '../../components/StaffLayout';
import { StatCard } from '../../components/staffUi';
import { ChildAvatar } from '../../components/ChildAvatar';
import { StudentsIcon } from '../../components/icons';
import { timeAgo } from '../../services/staffLive';
import { ApprovalQueue } from '../mastery/ApprovalQueue';
import { AccuracyTrendChart, SessionsPerDayChart } from './charts';
import { activityFeed, dailyAccuracy, sessionsPerDay, weekSummary } from './classOverview';
import { useClassOverview } from './useClassOverview';
import { pct } from './progressFormat';

export function TeacherDashboard() {
  const { rows, error, reload } = useClassOverview();
  const now = new Date();

  const summary = rows ? weekSummary(rows, now) : null;
  const trend = rows ? dailyAccuracy(rows, now, 28) : [];
  const perDay = rows ? sessionsPerDay(rows, now) : [];
  const feed = rows ? activityFeed(rows, 10) : [];

  return (
    <StaffLayout title="Dashboard" subtitle="This week across your students">
      {error && !rows && <p className="mb-4 text-sm text-calm-muted">{error}</p>}

      {/* Fixed-height grid: the cards keep their place while data loads. */}
      <div className="mb-6 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr))]">
        <StatCard label="Students" value={summary ? String(summary.students) : '–'} detail="assigned to you" icon={<StudentsIcon />} />
        <StatCard label="Sessions this week" value={summary ? String(summary.sessionsThisWeek) : '–'} detail="learning sessions started" />
        <StatCard
          label="First-try accuracy"
          value={summary ? pct(summary.accuracyThisWeek) : '–'}
          detail={summary?.answersThisWeek ? `this week, ${summary.answersThisWeek} answers` : 'no answers this week yet'}
        />
        <StatCard label="Pending approvals" value={summary ? String(summary.pendingApprovals) : '–'} detail="words ready for a board" />
        <StatCard label="Sentences spoken" value={summary ? String(summary.sentencesThisWeek) : '–'} detail="on the Talk board this week" />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-tile border border-calm-line bg-calm-surface p-5 shadow-soft">
          <h2 className="text-base font-semibold">First-try accuracy</h2>
          <p className="mb-3 text-sm text-calm-muted">Per day, last 4 weeks, all your students. Answers after a hint don't count.</p>
          <AccuracyTrendChart data={trend} />
        </section>
        <section className="rounded-tile border border-calm-line bg-calm-surface p-5 shadow-soft">
          <h2 className="text-base font-semibold">Sessions per day</h2>
          <p className="mb-3 text-sm text-calm-muted">Learning sessions this week, Monday to Sunday.</p>
          <SessionsPerDayChart data={perDay} />
        </section>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
        <ApprovalQueue onDecided={() => void reload()} />

        <section aria-labelledby="activity-heading" className="rounded-tile border border-calm-line bg-calm-surface p-5 shadow-soft">
          <h2 id="activity-heading" className="mb-3 text-base font-semibold">
            Recent activity
          </h2>
          {rows && feed.length === 0 && <p className="text-sm text-calm-muted">No sessions or sentences yet.</p>}
          <ol className="space-y-3">
            {feed.map((a) => (
              <li key={a.id} className="flex items-start gap-3">
                <ChildAvatar id={a.student.id} avatarUrl={a.student.avatarUrl} animal={a.student.avatarAnimal} className="h-8 w-8" />
                <div className="min-w-0 flex-1">
                  <Link to={`/teacher/students/${a.student.id}`} className="inline-block py-1 text-sm leading-snug hover:underline">
                    {a.text}
                  </Link>
                  <p className="text-xs text-calm-muted">
                    {a.kind === 'session' ? 'Learn' : 'Talk'} · {timeAgo(a.at)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </StaffLayout>
  );
}
