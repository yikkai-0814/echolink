/**
 * The child's home screen: the top bar greets the child ("Hi Adam!") with
 * their picture and star total, and three big choices fill the screen, always
 * in the same place:
 *   Learn -> Receptive Learning Engine   ("Today: Fruit" under it)
 *   Numbers -> Numbers 1 to 5, at the child's own level
 *   Talk  -> Communication board / AAC Engine
 * The adult-only "Log out" needs a long press so it can't be hit by accident.
 *
 * Coming back here re-loads the child's bundle, so changes the teacher made
 * meanwhile (sensory settings, units, board cards) apply without logging out.
 * A small line under the top bar tells adults whether all records are uploaded.
 * Portrait phones stack the choices; everything else shows them side by side.
 * With "Background pictures" on (sensory settings), soft clouds and hills sit
 * at the edges only, never behind a tile or text (HomeBackground.tsx).
 */
import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { useProfile } from './ProfileProvider';
import { useCalmTap } from '../components/useCalmTap';
import { HoldButton } from '../components/HoldButton';
import { LogoutIcon } from '../components/icons';
import { ChildTopBar } from '../components/ChildTopBar';
import { SyncStatusLine } from '../components/SyncStatusLine';
import { HomeClouds, SceneBand } from '../components/HomeBackground';
import { applyUpdateAtSafePoint } from '../services/pwa';
import { HOME_TILES } from '../components/pictures';
import { audioService } from '../services/audioService';
import { useChildLayout } from './childLayout';

/** Tile pictures: as big as the tile allows, 4.5rem to 12.5rem. */
const ART = 'size-[clamp(4rem,min(17vw,22vh),11rem)] shrink-0 stacked:size-[clamp(4rem,min(28vw,14vh),8rem)]';

/** Decorative: the tile's own words name the action. */
function TilePicture({ src }: { src: string }) {
  return <img src={src} alt="" draggable={false} className={ART} />;
}

function BigChoice({ label, detail, art, tone, onTap }: { label: string; detail?: string; art: ReactNode; tone: string; onTap: () => void }) {
  const tap = useCalmTap(onTap);
  return (
    <button
      type="button"
      {...tap}
      className={`flex h-full min-h-0 w-full flex-col items-center justify-center gap-4 rounded-big border-[6px] border-white px-2 text-calm-ink ledge [--ledge:#cfd8c4] stacked:flex-row stacked:gap-5 compact:gap-1 ${tone}`}
    >
      {art}
      <span className="flex max-w-full min-w-0 flex-col items-center gap-2 stacked:w-[9.5rem] stacked:items-start stacked:gap-0 compact:gap-0">
      <span className="text-[clamp(1.75rem,4vw,2.875rem)] leading-tight font-extrabold">{label}</span>
      {/* Always reserve the line, so all tiles keep the same layout. */}
      <span className="h-8 max-w-full truncate text-2xl leading-8 font-bold text-calm-muted stacked:h-7 stacked:text-xl stacked:leading-7 compact:h-6 compact:text-lg compact:leading-6">{detail}</span>
      </span>
    </button>
  );
}

export function ChildHome() {
  const { logout } = useAuth();
  const { bundle, refresh } = useProfile();
  const navigate = useNavigate();
  const { layout } = useChildLayout();

  useEffect(() => {
    void refresh();
    applyUpdateAtSafePoint(); // a waiting app update is installed here, never mid-session
  }, [refresh]);

  const units = bundle.units.filter((u) => u.cards.length > 0).map((u) => u.name);
  // "Background pictures" sensory setting (default on; older stored bundles don't have it).
  const scene = bundle.settings.backgroundPictures !== false;

  return (
    // --scene-h: the strip along the bottom kept for the background scene.
    <div className="relative flex h-full flex-col [--scene-h:clamp(2.25rem,10vh,6.5rem)]">
      <ChildTopBar
        greeting
        center={scene && layout !== 'stacked' ? <HomeClouds /> : undefined}
        end={
          <HoldButton
            label="Hold to log out"
            hint="Hold to log out"
            icon={<LogoutIcon className="h-6 w-6" />}
            align="end"
            onHold={() => {
              logout();
              navigate('/');
            }}
          />
        }
      />
      {/* Upload status for adults: its own line, so a long message never squeezes the top bar. */}
      <div className="child-gutter flex h-5 shrink-0 justify-end">
        <SyncStatusLine />
      </div>
      {/* The bottom padding keeps the scene strip free. It is kept with the
          background off too, so the tiles never move when it is switched. */}
      <main className="child-gutter mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-3 gap-6 pt-2 pb-[calc(var(--scene-h)+0.5rem)] stacked:grid-cols-1 stacked:grid-rows-3 stacked:gap-5 compact:gap-4">
        <BigChoice
          label="Learn"
          detail={units.length ? `Today: ${units.join(', ')}` : undefined}
          art={<TilePicture src={HOME_TILES.learn} />}
          tone="bg-calm-mint"
          onTap={() => {
            audioService.unlock(); // browsers only allow sound after a tap
            navigate('/child/learn');
          }}
        />
        <BigChoice
          label="Numbers"
          art={<TilePicture src={HOME_TILES.numbers} />}
          tone="bg-[#e7e0f5]"
          onTap={() => {
            audioService.unlock();
            navigate('/child/numbers');
          }}
        />
        <BigChoice
          label="Talk"
          art={<TilePicture src={HOME_TILES.talk} />}
          tone="bg-calm-sky"
          onTap={() => {
            audioService.unlock();
            navigate('/child/talk');
          }}
        />
      </main>
      {scene && <SceneBand tone="home" />}
    </div>
  );
}
