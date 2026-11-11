/**
 * Students: a searchable, sortable table of the teacher's students (an admin
 * sees all). Columns: name, assigned units, last active, first-try accuracy
 * (all time), stars, pending approvals. A row opens the student's page.
 * Search / sort are pure functions in classOverview.ts (tested).
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { StaffLayout } from '../../components/StaffLayout';
import { ChildAvatar } from '../../components/ChildAvatar';
import { SearchIcon, SortIcon, StarIcon } from '../../components/icons';
import { timeAgo } from '../../services/staffLive';
import { filterRows, sortRows, toRows, type SortKey } from './classOverview';
import { useClassOverview } from './useClassOverview';
import { Meter } from './Meter';
import { pct } from './progressFormat';

const COLUMNS: Array<{ key: SortKey; label: string; numeric?: boolean }> = [
  { key: 'name', label: 'Student' },
  { key: 'units', label: 'Assigned units' },
  { key: 'lastActive', label: 'Last active' },
  { key: 'accuracy', label: 'First-try accuracy', numeric: true },
  { key: 'stars', label: 'Stars', numeric: true },
  { key: 'pending', label: 'Pending approvals', numeric: true },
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
      <div className="rounded-tile border border-calm-line bg-calm-surface shadow-soft">
        <div className="flex flex-wrap items-center gap-3 border-b border-calm-line p-4">
          <label className="relative w-full max-w-xs">
            <span className="sr-only">Search students</span>
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-calm-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or unit"
              className="min-h-10 w-full rounded-lg border border-calm-line bg-calm-surface pr-3 pl-9 text-sm"
            />
          </label>
          {error && !rows && <p className="text-sm text-calm-muted">{error}</p>}
        </div>

        {/* A table; stacked cards on a phone (theme.css .stack-table). */}
        <div className="table-wrap">
          <table className="stack-table sortable w-full min-w-[38rem] text-left text-sm">
            <thead className="bg-calm-bg text-xs text-calm-muted uppercase">
              <tr>
                {COLUMNS.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className={`px-4 py-2 font-semibold tracking-wide ${c.numeric ? 'text-right' : ''}`}
                  >
                    <button type="button" onClick={() => toggleSort(c.key, c.numeric)} className="inline-flex min-h-6 items-center gap-1 hover:text-calm-ink">
                      {c.label}
                      <SortIcon direction={sort.key === c.key ? sort.dir : null} className={`h-4 w-4 ${sort.key === c.key ? '' : 'opacity-40'}`} />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {table.map((r) => (
                <tr key={r.id} onClick={() => navigate(`/teacher/students/${r.id}`)} className="cursor-pointer border-t border-calm-line hover:bg-calm-bg">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <ChildAvatar id={r.id} avatarUrl={r.avatarUrl} animal={r.avatarAnimal} className="h-9 w-9" />
                      <Link to={`/teacher/students/${r.id}`} className="inline-block min-w-6 py-1 font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
                        {r.name}
                      </Link>
                      {!r.active && <span className="rounded-full bg-calm-bg px-2 py-0.5 text-xs text-calm-muted">Deactivated</span>}
                    </div>
                  </td>
                  <td data-label="Assigned units" className="px-3 py-3 text-calm-muted">{r.units || '–'}</td>
                  <td data-label="Last active" className="px-3 py-3 text-calm-muted">{r.lastActive ? timeAgo(r.lastActive) : 'Not yet'}</td>
                  <td data-label="First-try accuracy" className="px-3 py-3">
                    <div className="ml-auto flex max-w-48 items-center justify-end gap-3">
                      {r.accuracy !== null && <Meter value={r.accuracy} title={`${r.name}: ${pct(r.accuracy)} right on the first try`} />}
                      <span className="w-10 text-right">{pct(r.accuracy)}</span>
                    </div>
                  </td>
                  <td data-label="Stars" className="px-3 py-3 text-right">
                    <span className="inline-flex items-center gap-1">
                      <StarIcon className="h-4 w-4 text-calm-star" />
                      {r.stars}
                    </span>
                  </td>
                  <td data-label="Pending approvals" className="px-3 py-3 text-right">
                    {r.pending > 0 ? <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">{r.pending}</span> : <span className="text-calm-muted">0</span>}
                  </td>
                </tr>
              ))}
              {rows && table.length === 0 && (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-3 py-8 text-center text-calm-muted">
                    {query ? `No student matches “${query}”.` : 'No students are assigned to you yet.'}
                  </td>
                </tr>
              )}
              {!rows && !error && (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-3 py-8 text-center text-calm-muted">
                    Loading…
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </StaffLayout>
  );
}
