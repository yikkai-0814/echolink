/**
 * The child's home screen: two big, always-in-the-same-place choices.
 *   Learn -> Receptive Learning Engine (phase b)
 *   Talk  -> Communication board / AAC Engine (phase c)
 * The adult-only "Log out" needs a long press so it can't be hit by accident.
 */
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import { useCalmTap } from '../components/useCalmTap';
import { HoldButton } from '../components/HoldButton';
import { BookIcon, SpeechIcon } from '../components/icons';
import type { ReactNode } from 'react';

function BigChoice({ label, icon, tone, onTap, disabled }: { label: string; icon: ReactNode; tone: string; onTap: () => void; disabled?: boolean }) {
  const tap = useCalmTap(() => !disabled && onTap());
  return (
    <button
      type="button"
      {...tap}
      aria-disabled={disabled}
      className={`flex h-64 w-64 flex-col items-center justify-center gap-4 rounded-[2rem] text-3xl font-medium text-calm-ink shadow-sm ring-1 ring-calm-line ${tone} ${disabled ? 'opacity-50' : ''}`}
    >
      {icon}
      {label}
    </button>
  );
}

export function ChildHome() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between px-6 py-4">
        <span className="text-2xl font-medium">Hi {user?.name}</span>
        <HoldButton
          onHold={() => {
            logout();
            navigate('/');
          }}
        >
          Hold to log out
        </HoldButton>
      </header>
      <main className="flex flex-1 flex-wrap items-center justify-center gap-10 px-6 pb-10">
        {/* Learn and Talk are wired up in phases (b) and (c). */}
        <BigChoice label="Learn" icon={<BookIcon />} tone="bg-calm-sage-soft" onTap={() => navigate('/child/learn')} disabled />
        <BigChoice label="Talk" icon={<SpeechIcon />} tone="bg-calm-sky-soft" onTap={() => navigate('/child/talk')} disabled />
      </main>
    </div>
  );
}
