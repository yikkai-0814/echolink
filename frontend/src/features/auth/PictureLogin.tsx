/**
 * Student Picture Login (Proposal Module 4): the child taps their own photo
 * (or their own illustrated animal) and goes straight to Home. No typing, no
 * password. Staff use the small button in the corner.
 *
 * While the server starts, the "Waking up" screen shows instead of an error,
 * and this page comes back by itself. The title and the pictures sit together in
 * just above the middle of the screen, and appear together once the list has arrived, so
 * nothing jumps.
 *
 * No star counts here: this screen is public, and stars are a personal reward,
 * not something to compare (Proposal Module 7).
 */
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { SLOW_MS, isConnectionProblem } from '../../services/serverReady';
import { useCalmTap } from '../../components/useCalmTap';
import { useAuth } from '../../app/AuthProvider';
import { homeFor } from '../../app/RequireRole';
import { ChildAvatar } from '../../components/ChildAvatar';
import { LockIcon } from '../../components/icons';
import { MeadowScene } from '../../components/MeadowScene';
import { WakingUp } from '../../components/WakingUp';
import { applyUpdateAtSafePoint } from '../../services/pwa';

interface Avatar {
  id: string;
  firstName: string;
  avatarUrl: string | null;
  avatarAnimal?: string | null;
}

function AvatarTile({ avatar, onChoose }: { avatar: Avatar; onChoose: (a: Avatar) => void }) {
  const tap = useCalmTap(() => onChoose(avatar));
  return (
    <button
      type="button"
      {...tap}
      className="ledge flex w-[clamp(7.5rem,min(40vw,36vh),15rem)] flex-col items-center gap-[clamp(0.25rem,2vh,1.125rem)] rounded-[2.25rem] bg-[#fffdf8] px-3 py-[clamp(0.75rem,4vh,2.125rem)] [--ledge:#d9cfbc]"
    >
      <ChildAvatar id={avatar.id} avatarUrl={avatar.avatarUrl} animal={avatar.avatarAnimal} className="size-[clamp(4.5rem,min(27vw,22vh),10.75rem)]" />
      <span className="max-w-full truncate text-[clamp(1.375rem,4.4vmin,2.25rem)] leading-tight font-extrabold">{avatar.firstName}</span>
    </button>
  );
}

export function PictureLogin() {
  const { user, loginChild } = useAuth();
  const navigate = useNavigate();
  const [avatars, setAvatars] = useState<Avatar[] | null>(null);
  const [waking, setWaking] = useState(false);
  const [problem, setProblem] = useState(false);

  const load = useCallback(async () => {
    try {
      setAvatars(await api.get<Avatar[]>('/auth/avatars'));
      setWaking(false);
    } catch (err) {
      if (isConnectionProblem(err)) setWaking(true);
      else setProblem(true);
    }
  }, []);

  useEffect(() => {
    applyUpdateAtSafePoint(); // nobody is mid-session here: safe moment for an app update
    void load();
  }, [load]);

  // No answer yet: the server is probably starting.
  useEffect(() => {
    if (avatars || problem) return;
    const t = window.setTimeout(() => setWaking(true), SLOW_MS);
    return () => window.clearTimeout(t);
  }, [avatars, problem]);

  // Already logged in (e.g. tablet reopened): go straight to the right home.
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  if (waking) return <WakingUp onReady={() => void load()} />;

  const choose = async (a: Avatar) => {
    const slow = window.setTimeout(() => setWaking(true), SLOW_MS);
    try {
      await loginChild(a.id);
      navigate('/child');
    } catch (err) {
      if (isConnectionProblem(err)) setWaking(true);
      else setProblem(true);
    } finally {
      window.clearTimeout(slow);
    }
  };

  const ready = Boolean(avatars) || problem;

  return (
    <div className="child-gutter child-bottom relative isolate flex min-h-full flex-col items-center pt-[max(1rem,env(safe-area-inset-top))] text-calm-ink">
      <MeadowScene />
      {/* A little above the middle: 3 parts of the free space above, 5 below. On a short screen the space above gives way first. */}
      <div className="shrink-0 grow-[3] basis-[0px]" />
      <h1 className={`${ready ? '' : 'invisible'} text-center text-[clamp(1.875rem,7vmin,3.5rem)] leading-tight font-extrabold`}>Who is here today?</h1>
      <p className={`${ready ? '' : 'invisible'} mt-2 text-[clamp(1.125rem,3.6vmin,1.75rem)] font-bold`}>Tap your picture</p>

      <main aria-busy={!ready} className="mt-[clamp(1rem,5vh,2.75rem)] flex w-full max-w-6xl flex-wrap justify-center gap-[clamp(1rem,3vmin,1.625rem)]">
        {avatars?.map((a) => <AvatarTile key={a.id} avatar={a} onChoose={(x) => void choose(x)} />)}
        {problem && <p className="rounded-tile bg-[#fffdf8] px-6 py-4 text-xl font-bold">Please ask your teacher for help.</p>}
      </main>

      {/* For adults, at the bottom. */}
      <div className="flex w-full shrink-0 grow-[5] basis-[0px] items-end justify-end">
        <Link
          to="/staff/login"
          data-adult-link
          aria-label="Staff: teacher and admin login"
          className="mt-8 flex min-h-touch shrink-0 items-center gap-3 rounded-full border-2 border-[#d9cdbb] bg-white px-6 text-[1.375rem] font-extrabold"
        >
          <LockIcon />
          Staff
        </Link>
      </div>
    </div>
  );
}
