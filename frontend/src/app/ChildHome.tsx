/**
 * The child's home screen: the top bar greets the child ("Good morning, Adam!") with
 * their picture and star total, and three big choices fill the screen, always
 * in the same place:
 *   Learn -> Receptive Learning Engine; the child chooses the unit there
 *   Numbers -> Numbers 1 to 5, at the child's own level
 *   Talk  -> Communication board / AAC Engine
 * A tap on a tile opens its page at once, with no animation.
 * The child's picture and the stars speak when tapped (ChildTopBar).
 * The adult-only "Log out" needs a long press so it can't be hit by accident.
 * It sits at the bottom right (in the top bar on a landscape phone).
 *
 * Coming back here re-loads the child's bundle, so changes the teacher made
 * meanwhile (sensory settings, units, board cards) apply without logging out.
 * A small line at the bottom left tells adults whether all records are uploaded.
 * Without a connection "Offline mode" shows under the greeting (OfflineNotice.tsx).
 * Portrait (phone or tablet): Learn, Numbers, Talk one under the other.
 * Landscape: side by side.
 * With "Background pictures" on (sensory settings), the meadow of the picture
 * login is behind it all (MeadowScene.tsx); a strip at the bottom stays free,
 * so its plants can be seen.
 */
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { useProfile } from './ProfileProvider';
import { useChildLayout } from './childLayout';
import { useCalmTap } from '../components/useCalmTap';
import { HoldButton } from '../components/HoldButton';
import { LogoutIcon } from '../components/icons';
import { ChildTopBar } from '../components/ChildTopBar';
import { OfflineBanner, OfflineChip } from '../components/OfflineNotice';
import { SyncStatusLine } from '../components/SyncStatusLine';
import { MeadowScene } from '../components/MeadowScene';
import { applyUpdateAtSafePoint } from '../services/pwa';
import { HOME_TILES } from '../components/pictures';
import { audioService } from '../services/audioService';

/** Tile pictures: 4rem to 18rem, and always smaller when the tile is short (the word keeps its place). */
const ART = 'min-h-0 object-contain stacked:max-h-full size-[clamp(4rem,min(24vw,34vh,100vh-28.5rem),18rem)] stacked:shrink-0 compact:size-[clamp(4rem,min(24vw,34vh),18rem)] stacked:size-[clamp(4rem,min(34vw,17vh),11rem)] upright:max-h-full upright:shrink-0 upright:size-[clamp(4rem,min(30vw,19vh),20rem)]';

/** Decorative: the tile's own words name the action. */
function TilePicture({ src }: { src: string }) {
  return <img src={src} alt="" draggable={false} className={ART} />;
}

interface ChoiceProps {
  label: string;
  picture: string;
  tone: string;
  onTap: () => void;
}

function BigChoice({ label, picture, tone, onTap }: ChoiceProps) {
  const tap = useCalmTap(onTap);
  return (
    <button
      type="button"
      {...tap}
      className={`flex h-full min-h-0 w-full flex-col items-center justify-center gap-[clamp(0.25rem,2.4vh,1.25rem)] overflow-hidden rounded-[2.25rem] border-[6px] border-white px-2 py-[clamp(0.25rem,1.5vh,0.75rem)] text-calm-ink ledge [--ledge:rgb(120_132_120/0.32)] stacked:flex-row stacked:gap-3 upright:flex-row upright:gap-[5vw] compact:gap-0 ${tone}`}
    >
      <TilePicture src={picture} />
      <span className="shrink-0 text-[clamp(2rem,5.4vw,4rem)] leading-tight font-extrabold stacked:w-[42vw] stacked:text-left stacked:text-[clamp(1.25rem,min(9.2vw,5.2vh),3.5rem)] upright:w-[40vw] upright:text-left upright:text-[clamp(3rem,8.5vw,6rem)] compact:text-[2.25rem]">
        {label}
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

  // The greeting never talks over the next page.
  useEffect(() => () => audioService.stopVoice(), []);

  const open = (path: string) => {
    audioService.unlock(); // browsers only allow sound after a tap
    navigate(path);
  };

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
      <ChildTopBar greeting end={inTopBar && <><OfflineChip />{logOut}</>} />
      {!inTopBar && <div className="child-gutter flex shrink-0 pt-4 stacked:pt-2 empty:hidden"><OfflineBanner /></div>}
      <main className="child-gutter mx-auto grid min-h-0 w-full max-w-[82rem] flex-1 grid-cols-3 grid-rows-[minmax(0,36rem)] content-center gap-7 pt-6 pb-[calc(var(--scene-h)+0.5rem)] stacked:grid-cols-1 stacked:grid-rows-3 stacked:gap-5 stacked:pt-4 upright:grid-cols-1 upright:grid-rows-[repeat(3,minmax(0,24rem))] compact:gap-4 compact:pt-1">
        <BigChoice
          label="Learn"
          picture={HOME_TILES.learn}
          tone="bg-[#d9f0e1]"
          onTap={() => open('/child/learn')}
        />
        <BigChoice
          label="Numbers"
          picture={HOME_TILES.numbers}
          tone="bg-[#e8e1f6]"
          onTap={() => open('/child/numbers')}
        />
        <BigChoice
          label="Talk"
          picture={HOME_TILES.talk}
          tone="bg-[#d6e7f7]"
          onTap={() => open('/child/talk')}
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
