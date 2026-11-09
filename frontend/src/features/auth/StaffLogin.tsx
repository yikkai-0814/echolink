/**
 * Teacher / Admin password login (Proposal Module 4).
 */
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { homeFor } from '../../app/RequireRole';
import { ApiError } from '../../services/apiClient';

export function StaffLogin() {
  const { user, loginStaff } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user && user.role !== 'CHILD') return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await loginStaff(email, password);
      navigate(homeFor(u.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cannot reach the server');
    } finally {
      setBusy(false);
    }
  };

  const field = 'min-h-touch w-full rounded-xl border border-calm-line bg-calm-surface px-4 text-lg';

  return (
    <div className="flex min-h-full items-center justify-center px-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-calm-surface p-8 shadow-sm ring-1 ring-calm-line">
        <h1 className="text-2xl font-semibold">Teacher / Admin login</h1>
        <label className="block space-y-1">
          <span className="text-sm text-calm-muted">Email</span>
          <input className={field} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-calm-muted">Password</span>
          <input
            className={field}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {/* Reserved line so an error message doesn't push the button down. */}
        <p className="min-h-6 text-sm text-calm-muted" role="alert">
          {error}
        </p>
        <button type="submit" disabled={busy} className="min-h-touch w-full rounded-2xl bg-calm-sky text-lg font-medium text-white disabled:opacity-60">
          {busy ? 'Logging in…' : 'Log in'}
        </button>
        <Link to="/" className="block text-center text-sm text-calm-muted">
          Back to picture login
        </Link>
      </form>
    </div>
  );
}
