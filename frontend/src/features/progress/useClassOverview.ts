/**
 * Loads every student the caller may see (a teacher: their own; an admin:
 * all), with their units and progress report, for the Dashboard and the
 * Students table. Uses only existing endpoints:
 *   GET /api/students, then per student GET /api/students/:id and
 *   GET /api/students/:id/progress   (2 requests per student, in parallel)
 *
 * Refreshes every 15 s and when the window gets focus. The last result is
 * kept in memory, so moving between Dashboard and Students shows data at
 * once (no loading flash, no layout jump).
 */
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { markRefreshFailed, markRefreshed } from '../../services/staffLive';
import type { StudentDetail, StudentSummary } from '../profile/studentTypes';
import { lastActive, type StudentOverview } from './classOverview';
import type { ProgressReport } from './progressTypes';

const POLL_MS = 15_000;
let cache: StudentOverview[] | null = null;

async function loadOverview(): Promise<StudentOverview[]> {
  const students = await api.get<StudentSummary[]>('/students');
  return Promise.all(
    students.map(async (student) => {
      const [detail, report] = await Promise.all([
        api.get<StudentDetail>(`/students/${student.id}`).catch(() => null),
        api.get<ProgressReport>(`/students/${student.id}/progress`).catch(() => null),
      ]);
      return {
        student,
        units: detail?.units.map((u) => u.nameEn) ?? [],
        learnLevel: detail?.settings.learnLevel,
        numbersLevel: detail?.settings.numbersLevel,
        report,
      };
    }),
  );
}

export function useClassOverview() {
  const [rows, setRows] = useState<StudentOverview[] | null>(cache);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const next = await loadOverview();
      cache = next;
      setRows(next);
      setError(null);
      const latest = next.map((r) => lastActive(r.report)).filter((t): t is string => !!t).sort().at(-1);
      markRefreshed(latest);
    } catch (e) {
      setError((e as Error).message);
      markRefreshFailed();
    }
  }, []);

  useEffect(() => {
    void reload();
    const timer = window.setInterval(() => void reload(), POLL_MS);
    const onFocus = () => void reload();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [reload]);

  return { rows, error, reload };
}
