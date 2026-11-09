/**
 * Admin: user management (Proposal Module 4).
 * Phase (a) lists teachers; creating/deactivating accounts and enrolling
 * students are added in phase (d).
 */
import { useEffect, useState } from 'react';
import { api } from '../../services/apiClient';
import { StaffLayout } from '../../components/StaffLayout';

interface Teacher {
  id: string;
  name: string;
  email: string;
  active: boolean;
  studentCount: number;
}

export function AdminHome() {
  const [teachers, setTeachers] = useState<Teacher[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<Teacher[]>('/admin/teachers').then(setTeachers).catch((e) => setError(e.message));
  }, []);

  return (
    <StaffLayout title="User management">
      {error && <p className="text-calm-muted">{error}</p>}
      <h2 className="mb-3 text-lg font-medium">Teachers</h2>
      <table className="w-full overflow-hidden rounded-2xl bg-calm-surface text-left ring-1 ring-calm-line">
        <thead className="bg-calm-bg text-sm text-calm-muted">
          <tr>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Email</th>
            <th className="px-4 py-3">Students</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {teachers?.map((t) => (
            <tr key={t.id} className="border-t border-calm-line">
              <td className="px-4 py-3">{t.name}</td>
              <td className="px-4 py-3 text-calm-muted">{t.email}</td>
              <td className="px-4 py-3">{t.studentCount}</td>
              <td className="px-4 py-3">{t.active ? 'Active' : 'Deactivated'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </StaffLayout>
  );
}
