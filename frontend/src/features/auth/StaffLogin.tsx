/**
 * Teacher / Admin password login (Proposal Module 4), in the staff portal
 * style: a brand panel and the sign-in form.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { useStaffZoom } from '../../app/viewportZoom';
import { homeFor } from '../../app/RequireRole';
import { ApiError } from '../../services/apiClient';
import { SLOW_MS, isConnectionProblem, waitForServer } from '../../services/serverReady';
import { Mascot } from '../../components/Mascot';

export function StaffLogin() {
  useStaffZoom();
  const { user, loginStaff } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const left = useRef(new AbortController());
  useEffect(() => {
    left.current = new AbortController();
    return () => left.current.abort();
  }, []);

  if (user && user.role !== 'CHILD') return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { signal } = left.current;
    const waking = () => setError('EchoLink is waking up. This can take up to a minute; you will be logged in when it is ready. If it stays here, check the Wi-Fi.');
    const slow = window.setTimeout(waking, SLOW_MS);
    try {
      const u = await loginStaff(email, password).catch(async (err) => {
        if (!isConnectionProblem(err)) throw err;
        waking();
        if (!(await waitForServer(signal))) throw err;
        return loginStaff(email, password);
      });
      if (!signal.aborted) navigate(homeFor(u.role));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Cannot reach the server');
    } finally {
      window.clearTimeout(slow);
      setBusy(false);
    }
  };

  const field = 'min-h-11 w-full rounded-lg border border-calm-line bg-calm-surface px-3 text-base';

  return (
    <div className="staff-theme flex min-h-full items-center justify-center px-[max(1rem,env(safe-area-inset-left))] py-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 sm:py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-big border border-calm-line bg-calm-surface shadow-lifted md:grid-cols-2">
        {/* Brand side */}
        <div className="hidden flex-col justify-between bg-accent-soft p-10 md:flex">
          <div className="flex items-center gap-2">
            <Mascot size={40} />
            <span className="text-xl font-bold tracking-tight text-accent-strong">EchoLink</span>
          </div>
          <div>
            <p className="text-2xl font-semibold leading-snug tracking-tight">Learn a word, then use it to communicate.</p>
            <p className="mt-3 text-sm text-calm-muted">Teacher and admin portal: progress, mastery approvals, content and accounts.</p>
          </div>
          <p className="text-xs text-calm-muted">PPDK USM prototype</p>
        </div>

        <form onSubmit={submit} className="space-y-4 p-6 sm:p-8 md:p-10">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
            <p className="mt-1 text-sm text-calm-muted">Teachers and administrators</p>
          </div>
          <label className="block space-y-1">
            <span className="text-sm font-medium">Email</span>
            <input className={field} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium">Password</span>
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
          <button type="submit" disabled={busy} className="min-h-11 w-full rounded-lg bg-calm-accent text-base font-semibold text-white shadow-soft hover:bg-accent-strong disabled:opacity-60">
            {busy ? 'Logging in…' : 'Log in'}
          </button>
          <Link to="/" className="block py-2 text-center text-sm text-calm-muted hover:text-calm-ink">
            Back to picture login
          </Link>
        </form>
      </div>
    </div>
  );
}
