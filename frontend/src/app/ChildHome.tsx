/**
 * The child's home screen: Echo the mascot says hello, and two big choices
 * that are always in the same place.
 *   Learn -> Receptive Learning Engine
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
import { SyncStatusLine } from '../components/SyncStatusLine';
import { applyUpdateAtSafePoint } from '../services/pwa';
import { Mascot } from '../components/Mascot';
import { LearnIllustration, TalkIllustration } from '../components/illustrations';
import { audioService } from '../services/audioService';

function BigChoice({ label, art, tone, onTap, disabled }: { label: string; art: ReactNode; tone: string; onTap: () => void; disabled?: boolean }) {
  const tap = useCalmTap(() => !disabled && onTap());
  return (
    <button
      type="button"
      {...tap}
      aria-disabled={disabled}
      className={`flex h-72 w-72 flex-col items-center justify-center gap-4 rounded-big text-3xl font-bold text-calm-ink shadow-soft active:shadow-none ${tone} ${disabled ? 'opacity-45' : ''}`}
    >
      {art}
      {label}
    </button>
  );
}

export function ChildHome() {
  const { user, logout } = useAuth();
  const { refresh } = useProfile();
  const navigate = useNavigate();

  useEffect(() => {
    void refresh();
    applyUpdateAtSafePoint(); // a waiting app update is installed here, never mid-session
  }, [refresh]);

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-start justify-between px-6 pt-4">
        <div className="flex items-end gap-3">
          <Mascot size={112} />
          {/* speech bubble from Echo */}
          <div className="relative mb-10 rounded-tile bg-calm-surface px-5 py-3 text-2xl font-semibold shadow-soft">
            Hi {user?.name}!
            <span aria-hidden className="absolute -left-2 bottom-3 h-4 w-4 rotate-45 bg-calm-surface" />
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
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
      </header>
      <main className="flex flex-1 flex-wrap items-center justify-center gap-10 px-6 pb-10">
        <BigChoice
          label="Learn"
          art={<LearnIllustration />}
          tone="bg-calm-mint"
          onTap={() => {
            audioService.unlock(); // browsers only allow sound after a tap
            navigate('/child/learn');
          }}
        />
        <BigChoice
          label="Talk"
          art={<TalkIllustration />}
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
