/**
 * Student Picture Login (Proposal Module 4): the child taps their own photo
 * (or their own illustrated animal) and goes straight to Home. No typing, no
 * password. Staff use the small button in the corner.
 *
 * While the server starts, the "Waking up" screen shows instead of an error,
 * and this page comes back by itself. The same for any other trouble with the
 * server: a child never meets an error here. The title and the pictures sit together in
 * just above the middle of the screen, and appear together once the list has arrived, so
 * nothing jumps.
 *
 * Portrait: the children are one under the other (picture left, name right), like
 * the choices on the home screen. Landscape: side by side.
 *
 * Without a connection the page shows the children who have used this tablet
 * before (tabletChildren.ts), with "Offline mode" at the top, and they log in as usual. It keeps asking for the
 * server, and the full list comes back by itself.
 *
 * No star counts here: this screen is public, and stars are a personal reward,
 * not something to compare (Proposal Module 7).
 */
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ApiError, api } from '../../services/apiClient';
import { CHECK_EVERY_MS, SLOW_MS, isConnectionProblem, pause, waitForServer } from '../../services/serverReady';
import { noteConnection } from '../../services/syncManager';
import { childrenOnTablet, keepOnly, type Avatar } from '../../services/tabletChildren';
import { useCalmTap } from '../../components/useCalmTap';
import { useAuth } from '../../app/AuthProvider';
import { homeFor } from '../../app/RequireRole';
import { ChildAvatar } from '../../components/ChildAvatar';
import { LockIcon } from '../../components/icons';
import { OfflineBanner } from '../../components/OfflineNotice';
import { MeadowScene } from '../../components/MeadowScene';
import { WakingUp } from '../../components/WakingUp';
import { applyUpdateAtSafePoint, subscribeUpdate } from '../../services/pwa';

function AvatarTile({ avatar, onChoose }: { avatar: Avatar; onChoose: (a: Avatar) => void }) {
  const tap = useCalmTap(() => onChoose(avatar));
  return (
    <button
      type="button"
      {...tap}
      className="ledge flex w-[clamp(7.5rem,min(40vw,36vh),15rem)] flex-col items-center gap-[clamp(0.25rem,2vh,1.125rem)] rounded-[2.25rem] bg-[#fffdf8] px-3 py-[clamp(0.75rem,4vh,2.125rem)] [--ledge:#d9cfbc] portrait:h-(--row) portrait:w-full portrait:flex-row portrait:gap-[6vw] portrait:py-0 portrait:pl-[10%]"
    >
      <ChildAvatar id={avatar.id} avatarUrl={avatar.avatarUrl} animal={avatar.avatarAnimal} className="size-[clamp(4.5rem,min(27vw,22vh),10.75rem)] portrait:size-[calc(var(--row)*0.78)]" />
      <span className="max-w-full truncate text-[clamp(1.375rem,4.4vmin,2.25rem)] leading-tight font-extrabold portrait:min-w-0 portrait:text-[clamp(1.5rem,min(8vw,var(--row)*0.4),4rem)]">{avatar.firstName}</span>
    </button>
  );
}

export function PictureLogin() {
  const { user, loginChild, loginChildOffline } = useAuth();
  const navigate = useNavigate();
  const [avatars, setAvatars] = useState<Avatar[] | null>(null);
  const [waking, setWaking] = useState(false);
  const [offline, setOffline] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await api.get<Avatar[]>('/auth/avatars');
      noteConnection(true);
      keepOnly(list.map((a) => a.id));
      setAvatars(list);
      setOffline(false);
      setWaking(false);
    } catch (err) {
      // An ApiError is an answer (the server is starting). Anything else: no connection.
      noteConnection(err instanceof ApiError);
      const here = err instanceof ApiError ? [] : childrenOnTablet();
      if (here.length > 0) setAvatars(here);
      setOffline(here.length > 0);
      setWaking(here.length === 0);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Nobody is mid-session here: safe moment for an app update. The browser usually
  // reports a waiting update just after this page has opened, so listen for it too.
  useEffect(() => {
    applyUpdateAtSafePoint();
    return subscribeUpdate(applyUpdateAtSafePoint);
  }, []);

  // Offline: get the full list as soon as there is a connection.
  useEffect(() => {
    if (!offline) return;
    const stop = new AbortController();
    void (async () => {
      while (await waitForServer(stop.signal)) {
        await load(); // success ends this loop: `offline` becomes false
        await pause(CHECK_EVERY_MS, stop.signal);
      }
    })();
    return () => stop.abort();
  }, [offline, load]);

  // No answer yet: the server is probably starting.
  useEffect(() => {
    if (avatars) return;
    const t = window.setTimeout(() => setWaking(true), SLOW_MS);
    return () => window.clearTimeout(t);
  }, [avatars]);

  // Already logged in (e.g. tablet reopened): go straight to the right home.
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  if (waking) return <WakingUp onReady={() => void load()} />;

  const choose = async (a: Avatar) => {
    if (offline && loginChildOffline(a.id)) return navigate('/child');
    const slow = window.setTimeout(() => setWaking(true), SLOW_MS);
    try {
      await loginChild(a.id);
      navigate('/child');
    } catch (err) {
      if (!(err instanceof ApiError) && loginChildOffline(a.id)) navigate('/child');
      else if (err instanceof ApiError && isConnectionProblem(err)) setWaking(true);
      else void load(); // no connection, or this child was just made inactive: show who can log in now
    } finally {
      window.clearTimeout(slow);
    }
  };

  const ready = Boolean(avatars);

  return (
    <div className="child-gutter child-bottom relative isolate flex min-h-full flex-col items-center pt-[max(1rem,env(safe-area-inset-top))] text-calm-ink">
      <MeadowScene />
      <OfflineBanner />
      {/* A little above the middle: 3 parts of the free space above, 5 below. On a short screen the space above gives way first. */}
      <div className="shrink-0 grow-[3] basis-[0px]" />
      <h1 className={`${ready ? '' : 'invisible'} text-center text-[clamp(1.875rem,7vmin,3.5rem)] leading-tight font-extrabold`}>Who is here today?</h1>
      <p className={`${ready ? '' : 'invisible'} mt-2 text-[clamp(1.125rem,3.6vmin,1.75rem)] font-bold compact:mt-0`}>Tap your picture</p>

      <main
        aria-busy={!ready}
        className="compact:mb-4 compact:px-24 mt-[clamp(1rem,5vh,2.75rem)] flex w-full max-w-6xl flex-wrap justify-center gap-[clamp(1rem,3vmin,1.625rem)] portrait:max-w-3xl portrait:flex-col portrait:flex-nowrap"
        // Portrait: one card under the other. --row: a card's height, lower when there are many children.
        style={{ '--row': `clamp(5.5rem, ${Math.round(52 / Math.max(avatars?.length ?? 1, 3))}vh, 14rem)` } as CSSProperties}
      >
        {avatars?.map((a) => <AvatarTile key={a.id} avatar={a} onChoose={(x) => void choose(x)} />)}
      </main>

      {/* For adults, at the bottom right. */}
      <div className="flex w-full shrink-0 grow-[5] basis-[0px] items-end justify-end">
        <Link
          to="/staff/login"
          data-adult-link
          aria-label="Staff: teacher and admin login"
          className="mt-8 flex min-h-touch compact:absolute compact:right-4 compact:bottom-2 compact:gap-2 compact:px-4 compact:text-base shrink-0 items-center gap-3 rounded-full border-2 border-[#d9cdbb] bg-white px-6 text-[1.375rem] font-extrabold"
        >
          <LockIcon />
          Staff
        </Link>
      </div>
    </div>
  );
}
