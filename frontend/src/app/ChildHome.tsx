/**
 * The child's home screen: the top bar greets the child ("Good morning, Adam!") with
 * their picture and star total, and three big choices fill the screen, always
 * in the same place:
 *   Learn -> Receptive Learning Engine   ("Today: Fruit" under it)
 *   Numbers -> Numbers 1 to 5, at the child's own level
 *   Talk  -> Communication board / AAC Engine
 * A tap answers at once: the tile goes down, its picture rises and the other two
 * fade back, then the page opens (OPEN_MS). With animations off it opens at once.
 * The child's picture and the stars speak when tapped (ChildTopBar).
 * The adult-only "Log out" needs a long press so it can't be hit by accident.
 * It sits at the bottom right (in the top bar on a landscape phone).
 *
 * Coming back here re-loads the child's bundle, so changes the teacher made
 * meanwhile (sensory settings, units, board cards) apply without logging out.
 * A small line at the bottom left tells adults whether all records are uploaded.
 * Portrait phones stack the choices; everything else shows them side by side.
 * With "Background pictures" on (sensory settings), the meadow of the picture
 * login is behind it all (MeadowScene.tsx); a strip at the bottom stays free,
 * so its plants can be seen.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { useProfile } from './ProfileProvider';
import { useChildLayout } from './childLayout';
import { useCalmTap } from '../components/useCalmTap';
import { HoldButton } from '../components/HoldButton';
import { LogoutIcon } from '../components/icons';
import { ChildTopBar } from '../components/ChildTopBar';
import { SyncStatusLine } from '../components/SyncStatusLine';
import { MeadowScene } from '../components/MeadowScene';
import { applyUpdateAtSafePoint } from '../services/pwa';
import { HOME_TILES } from '../components/pictures';
import { audioService } from '../services/audioService';
import { motionAllowed } from '../features/rewards/celebrate';

/** Time to see which tile was tapped before its page opens. */
const OPEN_MS = 320;

/** Tile pictures: as big as the tile allows, 4rem to 18rem. */
const ART = 'size-[clamp(4rem,min(24vw,34vh,100vh-28.5rem),18rem)] shrink-0 compact:size-[clamp(4rem,min(24vw,34vh),18rem)] stacked:size-[clamp(4rem,min(34vw,17vh),11rem)]';

/** Decorative: the tile's own words name the action. */
function TilePicture({ src, hop }: { src: string; hop: boolean }) {
  return <img src={src} alt="" draggable={false} className={`${ART} ${hop ? 'animate-calm-hop' : ''}`} />;
}

interface ChoiceProps {
  label: string;
  detail?: string;
  picture: string;
  tone: string;
  /** This tile was tapped, another one was, or none yet. */
  state: 'chosen' | 'other' | 'waiting';
  onTap: () => void;
}

function BigChoice({ label, detail, picture, tone, state, onTap }: ChoiceProps) {
  const tap = useCalmTap(onTap);
  return (
    <button
      type="button"
      {...tap}
      style={{ transitionProperty: 'transform, box-shadow, opacity' }}
      className={`relative flex h-full min-h-0 w-full flex-col items-center justify-center gap-5 rounded-[2.25rem] border-[6px] border-white px-2 text-calm-ink ledge [--ledge:rgb(120_132_120/0.32)] stacked:flex-row stacked:gap-3 compact:gap-0 ${tone} ${state === 'chosen' ? 'ledge-down' : ''} ${state === 'other' ? 'opacity-50' : ''}`}
    >
      <TilePicture src={picture} hop={state === 'chosen'} />
      <span className="text-[clamp(2rem,5.4vw,4rem)] leading-tight font-extrabold stacked:relative stacked:w-[42vw] stacked:text-left stacked:text-[clamp(1.75rem,9.2vw,3.5rem)] compact:text-[2.25rem]">
        {label}
        {/* Outside the flow, so the picture and the word sit in the same place on all three tiles. */}
        {detail && (
          <span className="absolute inset-x-3 bottom-3 truncate text-2xl leading-8 font-bold text-calm-muted stacked:inset-x-0 stacked:top-full stacked:bottom-auto stacked:text-lg stacked:leading-6 compact:bottom-1 compact:text-base compact:leading-5">{detail}</span>
        )}
      </span>
    </button>
  );
}

export function ChildHome() {
  const { logout } = useAuth();
  const { bundle, refresh } = useProfile();
  const navigate = useNavigate();
  const inTopBar = useChildLayout().layout === 'compact';

  useEffect(() => {
    void refresh();
    applyUpdateAtSafePoint(); // a waiting app update is installed here, never mid-session
  }, [refresh]);

  // One choice at a time: the first tap wins, later taps wait for the new page.
  const [chosen, setChosen] = useState<string | null>(null);
  const opening = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (opening.current !== null) window.clearTimeout(opening.current);
      opening.current = null;
      audioService.stopVoice(); // the greeting never talks over the next page
    },
    [],
  );
  const open = (path: string) => {
    if (opening.current !== null) return;
    audioService.unlock(); // browsers only allow sound after a tap
    if (!motionAllowed()) return navigate(path);
    setChosen(path);
    opening.current = window.setTimeout(() => navigate(path), OPEN_MS);
  };
  const choice = (path: string) => ({
    state: chosen === null ? ('waiting' as const) : chosen === path ? ('chosen' as const) : ('other' as const),
    onTap: () => open(path),
  });

  const units = bundle.units.filter((u) => u.cards.length > 0).map((u) => u.name);
  // "Background pictures" sensory setting (default on; older stored bundles don't have it).
  const scene = bundle.settings.backgroundPictures !== false;

  const logOut = (
    <HoldButton
      label="Hold to log out"
      hint="Hold to log out"
      icon={<LogoutIcon className="h-6 w-6" />}
      align="end"
      hintAbove={!inTopBar}
      onHold={() => {
        logout();
        navigate('/');
      }}
    />
  );

  return (
    // --scene-h: the strip along the bottom kept for the meadow's plants and the adult controls.
    <div className="relative isolate flex h-full flex-col [--scene-h:clamp(5.5rem,13vh,8rem)] stacked:[--scene-h:max(10vh,4.5rem)] compact:[--scene-h:12vh]">
      {scene && <MeadowScene />}
      <ChildTopBar greeting end={inTopBar && logOut} />
      <main className="child-gutter mx-auto grid min-h-0 w-full max-w-[82rem] flex-1 grid-cols-3 grid-rows-[minmax(0,36rem)] content-center gap-7 pt-5 pb-[calc(var(--scene-h)+2rem)] stacked:grid-cols-1 stacked:grid-rows-3 stacked:gap-5 stacked:pt-3 stacked:pb-[calc(var(--scene-h)+1.5rem)] compact:gap-4 compact:pt-1 compact:pb-[calc(var(--scene-h)+0.5rem)]">
        <BigChoice
          label="Learn"
          detail={units.length ? `Today: ${units.join(', ')}` : undefined}
          picture={HOME_TILES.learn}
          tone="bg-[#d9f0e1]"
          {...choice('/child/learn')}
        />
        <BigChoice
          label="Numbers"
          picture={HOME_TILES.numbers}
          tone="bg-[#e8e1f6]"
          {...choice('/child/numbers')}
        />
        <BigChoice
          label="Talk"
          picture={HOME_TILES.talk}
          tone="bg-[#d6e7f7]"
          {...choice('/child/talk')}
        />
      </main>
      {/* For adults: are all records uploaded, and log out. */}
      <div className="child-gutter child-bottom absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 compact:pb-1">
        <SyncStatusLine />
        {!inTopBar && logOut}
      </div>
    </div>
  );
}
