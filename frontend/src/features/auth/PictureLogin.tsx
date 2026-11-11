/**
 * Student Picture Login (Proposal Module 4): the child taps their own photo
 * (or their own illustrated animal). No typing, no password. Staff use the
 * small link under the card.
 *
 * One centred card: Echo, the question, a short subtitle and big picture
 * tiles. Tile and picture sizes follow the screen (two per row on a small
 * phone, all in one row on a landscape phone).
 *
 * Layout: the card is centred in the space between the top of the screen and
 * the adult links (margin-block: auto), the links sit at the bottom just above
 * the background scene, and the scene keeps its own strip. When the screen is
 * too short for everything, the auto margins become 0: the page is top-aligned
 * and scrolls instead of cutting anything off. The card stays invisible until
 * the pictures' list has arrived (at most 1 s), so it appears once, already in
 * its final place: a centred card that grew from one row of tiles to two would
 * otherwise jump. The links and the scene don't depend on it.
 *
 * No star counts here: this screen is public, and stars are a personal reward,
 * not something to compare (Proposal Module 7).
 */
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { useCalmTap } from '../../components/useCalmTap';
import { useAuth } from '../../app/AuthProvider';
import { homeFor } from '../../app/RequireRole';
import { SymbolCredit } from '../../components/SymbolCredit';
import { ChildAvatar } from '../../components/ChildAvatar';
import { Mascot } from '../../components/Mascot';
import { SceneBand } from '../../components/HomeBackground';
import { applyUpdateAtSafePoint } from '../../services/pwa';

interface Avatar {
  id: string;
  firstName: string;
  avatarUrl: string | null;
  avatarAnimal?: string | null;
}

const AVATAR = 'size-[clamp(4.5rem,min(26vw,22vh),10rem)]';
const TILE = 'flex w-[clamp(7rem,min(38vw,34vh),14rem)] flex-col items-center gap-1 p-[clamp(0.5rem,2vmin,1.25rem)]';
const NAME = 'max-w-full truncate text-[clamp(1.25rem,4vmin,1.875rem)] font-extrabold';

function AvatarTile({ avatar, onChoose }: { avatar: Avatar; onChoose: (a: Avatar) => void }) {
  const tap = useCalmTap(() => onChoose(avatar));
  return (
    <button
      type="button"
      {...tap}
      className={`${TILE} rounded-big bg-calm-bg active:shadow-none`}
    >
      <ChildAvatar id={avatar.id} avatarUrl={avatar.avatarUrl} animal={avatar.avatarAnimal} className={`${AVATAR} shadow-soft`} />
      <span className={NAME}>{avatar.firstName}</span>
    </button>
  );
}

export function PictureLogin() {
  const { user, loginChild } = useAuth();
  const navigate = useNavigate();
  const [avatars, setAvatars] = useState<Avatar[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  // Show the card when the list is in (or after 1 s on a slow connection), so it never jumps.
  const [waitedLong, setWaitedLong] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setWaitedLong(true), 1000);
    return () => window.clearTimeout(t);
  }, []);
  const cardReady = avatars !== null || problem !== null || waitedLong;

  useEffect(() => {
    applyUpdateAtSafePoint(); // nobody is mid-session here: safe moment for an app update
    api
      .get<Avatar[]>('/auth/avatars')
      .then(setAvatars)
      .catch(() => setProblem('Cannot reach EchoLink. Please ask your teacher.'));
  }, []);

  // Already logged in (e.g. tablet reopened): go straight to the right home.
  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const choose = async (a: Avatar) => {
    try {
      await loginChild(a.id);
      navigate('/child');
    } catch {
      setProblem('Please ask your teacher for help.');
    }
  };

  return (
    // --scene-h: the strip along the bottom kept for the background scene (the links sit above it).
    <div className="child-gutter relative flex min-h-full flex-col items-center gap-[clamp(0.25rem,1.5vh,1rem)] pt-[max(clamp(0.5rem,3vh,5rem),env(safe-area-inset-top))] pb-[calc(var(--scene-h)+clamp(0.25rem,1vh,1rem))] [--scene-h:clamp(1.5rem,6vh,5rem)]">
      <section aria-busy={!cardReady} className={`my-auto flex w-full max-w-4xl flex-col items-center gap-[clamp(0.5rem,3vh,1.5rem)] rounded-big bg-calm-surface px-[clamp(1rem,4vw,2rem)] py-[clamp(1rem,3vh,2rem)] shadow-soft ${cardReady ? '' : 'invisible'}`}>
        <div className="flex items-center gap-[clamp(0.5rem,2vw,1rem)]">
          <Mascot size={88} className="size-[clamp(3rem,9vh,5.5rem)] shrink-0" />
          <div className="min-w-0">
            <h1 className="text-[clamp(1.5rem,4.5vmin_+_0.5rem,2.25rem)] leading-tight font-extrabold text-calm-ink">Who is here today?</h1>
            <p className="mt-1 text-[clamp(1.05rem,3vmin_+_0.4rem,1.5rem)] leading-snug font-semibold text-calm-muted">Tap your picture to start</p>
          </div>
        </div>

        <div className="flex w-full flex-wrap justify-center gap-[clamp(0.75rem,3vmin,1.5rem)]">
          {avatars?.map((a) => <AvatarTile key={a.id} avatar={a} onChoose={choose} />)}
          {/* While loading: an invisible tile of the same size, so nothing moves when they arrive. */}
          {!avatars && !problem && (
            <div aria-hidden className={`invisible ${TILE}`}>
              <div className={AVATAR} />
              <span className={NAME}>&nbsp;</span>
            </div>
          )}
        </div>
        {problem && <p className="text-xl text-calm-muted">{problem}</p>}
      </section>

      {/* Adult links (not for the child). At the bottom, right after the card's lower auto margin. */}
      <div className="flex flex-col items-center gap-1 compact:flex-row compact:gap-4">
        <Link to="/staff/login" data-adult-link className="rounded-lg px-4 py-2 text-sm text-calm-muted underline underline-offset-4">
          Teacher / Admin login
        </Link>
        <SymbolCredit />
      </div>
      <SceneBand tone="login" />
    </div>
  );
}
