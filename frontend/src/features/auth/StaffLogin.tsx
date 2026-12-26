/**
 * Teacher / Admin password login (Proposal Module 4), in the staff portal
 * style: the meadow with what the portal is for, and the sign-in form.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { useStaffZoom } from '../../app/viewportZoom';
import { homeFor } from '../../app/RequireRole';
import { ApiError } from '../../services/apiClient';
import { SLOW_MS, isConnectionProblem, waitForServer } from '../../services/serverReady';
import { Logo } from '../../components/Logo';
import { MeadowScene } from '../../components/MeadowScene';
import { buttonClass, inputClass } from '../../components/staffUi';

export function StaffLogin() {
  useStaffZoom();
  const { user, loginStaff } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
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

  const field = `${inputClass} min-h-13 px-5! text-base!`;

  return (
    <div className="staff-theme flex min-h-full items-center justify-center px-[max(1rem,env(safe-area-inset-left))] py-[max(1.5rem,env(safe-area-inset-top))] sm:px-6 sm:py-10">
      <div className="flex w-full max-w-[65rem] overflow-hidden rounded-big bg-calm-surface shadow-[0_24px_50px_rgb(74_84_64/0.16)] md:min-h-[38.75rem]">
        {/* What the portal is for, over the meadow of the children's screens. */}
        <div className="relative isolate hidden w-[46%] shrink-0 flex-col gap-3.5 px-11 py-12 md:flex">
          <MeadowScene panel />
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-[1.375rem] font-semibold tracking-tight">EchoLink</span>
          </div>
          <p className="mt-8.5 text-[2rem] leading-tight font-semibold tracking-[-0.025em]">Learn a word, then use it to communicate.</p>
          <p className="text-lg text-[#3c4454]">Progress, mastery approvals, content and accounts in one place.</p>
        </div>

        <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-5 p-6 sm:p-10 lg:px-14">
          <div>
            <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.025em]">Sign in</h1>
            <p className="mt-2 text-lg text-calm-muted">Teachers and administrators</p>
          </div>
          <label className="block space-y-2">
            <span className="block text-base font-semibold">Email</span>
            <input className={field} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <div className="space-y-2">
            <label htmlFor="staff-password" className="block text-base font-semibold">
              Password
            </label>
            <div className="relative">
              <input
                id="staff-password"
                className={`${field} pr-24!`}
                type={shown ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                aria-label={shown ? 'Hide password' : 'Show password'}
                onClick={() => setShown(!shown)}
                className="absolute inset-y-1 right-1 min-w-18 rounded-lg bg-calm-bg px-3 text-base font-semibold hover:bg-calm-line"
              >
                {shown ? 'Hide' : 'Show'}
              </button>
            </div>
            <p className="text-calm-muted">Forgot it? Ask your administrator to reset it.</p>
          </div>
          {/* Reserved line so an error message doesn't push the button down. */}
          <p className="-my-2 min-h-6 text-warn" role="alert">
            {error}
          </p>
          <button type="submit" disabled={busy} className={`${buttonClass.primary} min-h-13 w-full text-[1.0625rem]!`}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
          <Link to="/" className="inline-flex min-h-12 items-center gap-2.5 self-center px-4 text-base font-semibold hover:underline">
            <span aria-hidden>←</span> Back to picture login
          </Link>
        </form>
      </div>
    </div>
  );
}
