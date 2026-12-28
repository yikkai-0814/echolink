/**
 * Students: a searchable, sortable table of the teacher's students (an admin
 * sees all). Columns: name, units, Learn and Numbers level, first-try accuracy
 * (all time), last active, stars, words and levels waiting for approval. A row opens the student's page.
 * Search / sort are pure functions in classOverview.ts (tested).
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StaffLayout } from '../../components/StaffLayout';
import { ChildAvatar } from '../../components/ChildAvatar';
import { SortIcon } from '../../components/icons';
import { Chip, boxClass, inputClass, tableClass } from '../../components/staffUi';
import { timeAgo } from '../../services/staffLive';
import { filterRows, sortRows, toRows, type SortKey } from './classOverview';
import { useClassOverview } from './useClassOverview';
import { Meter } from './Meter';
import { pct } from './progressFormat';

const COLUMNS: Array<{ key: SortKey; label: string; numeric?: boolean }> = [
  { key: 'name', label: 'Student' },
  { key: 'units', label: 'Units' },
  { key: 'learn', label: 'Learn' },
  { key: 'numbers', label: 'Numbers' },
  { key: 'accuracy', label: 'First-try accuracy', numeric: true },
  { key: 'lastActive', label: 'Last active' },
  { key: 'stars', label: 'Stars', numeric: true },
  { key: 'pending', label: 'Waiting', numeric: true },
];

export function StudentsPage() {
  const { rows, error } = useClassOverview();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; dir: 'asc' | 'desc' }>({ key: 'name', dir: 'asc' });

  const table = rows ? sortRows(filterRows(toRows(rows), query), sort.key, sort.dir) : [];
  const toggleSort = (key: SortKey, numeric?: boolean) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: numeric || key === 'lastActive' ? 'desc' : 'asc' }));

  return (
    <StaffLayout title="Students" subtitle={rows ? `${rows.length} ${rows.length === 1 ? 'student' : 'students'}` : undefined}>
      <div className={`${boxClass} overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4.5">
          <label className="w-full max-w-[21.25rem]">
            <span className="sr-only">Search students</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or unit" className={inputClass} />
          </label>
          <p role="status" className="text-calm-muted">
            {rows ? `${table.length} of ${rows.length} shown` : error}
          </p>
        </div>

        {/* A table; stacked cards on a phone (theme.css .stack-table). */}
        <div className="table-wrap border-t border-calm-line">
          <table className="stack-table sortable w-full min-w-[44rem] text-left">
            <thead className={tableClass.head}>
              <tr>
                {COLUMNS.map((c) => (
                  <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={`${tableClass.th} py-1!`}>
                    <button type="button" onClick={() => toggleSort(c.key, c.numeric)} className="inline-flex min-h-9 items-center gap-1 text-left leading-tight">
                      {c.label}
                      <SortIcon direction={sort.key === c.key ? sort.dir : null} className={`h-4 w-4 shrink-0 ${sort.key === c.key ? '' : 'opacity-50'}`} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {table.map((r) => (
                <tr key={r.id} onClick={() => navigate(`/teacher/students/${r.id}`)} className={`${tableClass.row} cursor-pointer hover:bg-pale`}>
                  <td className={tableClass.td}>
                    <div className="flex items-center gap-3">
                      <ChildAvatar id={r.id} avatarUrl={r.avatarUrl} animal={r.avatarAnimal} className="size-9.5" />
                      <Link
                        to={`/teacher/students/${r.id}`}
                        className="inline-flex min-h-11 min-w-6 items-center font-semibold text-accent-strong hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {r.name}
                      </Link>
                      {!r.active && <Chip tone="off">Inactive</Chip>}
                    </div>
                  </td>
                  <td data-label="Units" className={tableClass.td}>{r.units || '–'}</td>
                  <td data-label="Learn" className={`${tableClass.td} whitespace-nowrap`}>Level {r.learn}</td>
                  <td data-label="Numbers" className={`${tableClass.td} whitespace-nowrap`}>Level {r.numbers}</td>
                  <td data-label="First-try accuracy" className={tableClass.td}>
                    <div className="flex w-full max-w-48 items-center gap-2.5">
                      {r.accuracy !== null && <Meter value={r.accuracy} target={r.threshold} title={`${r.name}: ${pct(r.accuracy)} right on the first try`} />}
                      <span className="ml-auto w-11 shrink-0 text-right font-semibold">{pct(r.accuracy)}</span>
                    </div>
                  </td>
                  <td data-label="Last active" className={tableClass.td}>{r.lastActive ? timeAgo(r.lastActive) : 'Not yet'}</td>
                  <td data-label="Stars" className={tableClass.td}>{r.stars}</td>
                  <td data-label="Waiting" className={`${tableClass.td} ${r.pending > 0 ? 'font-semibold text-accent-strong' : 'text-calm-muted'}`}>{r.pending}</td>
                </tr>
              ))}
              {rows && table.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-5 py-8 text-center text-calm-muted">
                    {query ? 'No student or unit matches that search.' : 'No students are assigned to you yet.'}
                  </td>
                </tr>
              )}
              {!rows && !error && (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-5 py-8 text-center text-calm-muted">
                    Loading…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-calm-muted">Tap a student to change their level, units, board and sensory settings.</p>
    </StaffLayout>
  );
}
