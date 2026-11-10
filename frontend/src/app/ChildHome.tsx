/**
 * The child's home screen: the top bar greets the child ("Hi Adam!") with
 * their picture and star total, and two big choices fill the screen, always
 * in the same place:
 *   Learn -> Receptive Learning Engine   ("Today: Fruit" under it)
 *   Talk  -> Communication board / AAC Engine
 * The adult-only "Log out" needs a long press so it can't be hit by accident.
 *
 * Coming back here re-loads the child's bundle, so changes the teacher made
 * meanwhile (sensory settings, units, board cards) apply without logging out.
 * A small line under Log out tells adults whether all records are uploaded.
 */
import { useEffect, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { useProfile } from './ProfileProvider';
import { useCalmTap } from '../components/useCalmTap';
import { HoldButton } from '../components/HoldButton';
import { ChildTopBar } from '../components/ChildTopBar';
import { SyncStatusLine } from '../components/SyncStatusLine';
import { applyUpdateAtSafePoint } from '../services/pwa';
import { LearnIllustration, TalkIllustration } from '../components/illustrations';
import { audioService } from '../services/audioService';

function BigChoice({ label, detail, art, tone, onTap }: { label: string; detail?: string; art: ReactNode; tone: string; onTap: () => void }) {
  const tap = useCalmTap(onTap);
  return (
    <button
      type="button"
      {...tap}
      className={`flex h-full min-h-0 w-full flex-col items-center justify-center gap-4 rounded-big text-calm-ink shadow-soft active:shadow-none ${tone}`}
    >
      {art}
      <span className="text-5xl font-extrabold">{label}</span>
      {/* Always reserve the line, so Learn and Talk keep the same layout. */}
      <span className="h-8 text-2xl font-bold text-calm-muted">{detail}</span>
    </button>
  );
}

export function ChildHome() {
  const { logout } = useAuth();
  const { bundle, refresh } = useProfile();
  const navigate = useNavigate();

  useEffect(() => {
    void refresh();
    applyUpdateAtSafePoint(); // a waiting app update is installed here, never mid-session
  }, [refresh]);

  const units = bundle.units.filter((u) => u.cards.length > 0).map((u) => u.name);

  return (
    <div className="flex h-full flex-col">
      <ChildTopBar
        greeting
        end={
          <div className="flex flex-col items-end gap-1 pt-4">
            <HoldButton
              label="Hold to log out"
              hint="Keep holding to log out"
              showLabel
              align="end"
              onHold={() => {
                logout();
                navigate('/');
              }}
            />
            <SyncStatusLine />
          </div>
        }
      />
      <main className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-2 gap-6 px-6 pt-2 pb-6">
        <BigChoice
          label="Learn"
          detail={units.length ? `Today: ${units.join(', ')}` : undefined}
          art={<LearnIllustration size={200} />}
          tone="bg-calm-mint"
          onTap={() => {
            audioService.unlock(); // browsers only allow sound after a tap
            navigate('/child/learn');
          }}
        />
        <BigChoice
          label="Talk"
          art={<TalkIllustration size={200} />}
          tone="bg-calm-sky"
          onTap={() => {
            audioService.unlock();
            navigate('/child/talk');
          }}
        />
      </main>
    </div>
  );
}
