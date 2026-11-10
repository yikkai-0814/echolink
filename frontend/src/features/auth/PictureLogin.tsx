/**
 * Student Picture Login (Proposal Module 4): the child taps their own photo.
 * No typing, no password. Staff use the small link at the bottom.
 */
import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../../services/apiClient';
import { useCalmTap } from '../../components/useCalmTap';
import { useAuth } from '../../app/AuthProvider';
import { homeFor } from '../../app/RequireRole';
import { SymbolCredit } from '../../components/SymbolCredit';
import { applyUpdateAtSafePoint } from '../../services/pwa';

interface Avatar {
  id: string;
  firstName: string;
  avatarUrl: string | null;
}

function AvatarTile({ avatar, onChoose }: { avatar: Avatar; onChoose: (a: Avatar) => void }) {
  const tap = useCalmTap(() => onChoose(avatar));
  return (
    <button
      type="button"
      {...tap}
      className="flex w-44 flex-col items-center gap-3 rounded-big bg-calm-surface p-5 shadow-soft active:shadow-none"
    >
      <img src={avatar.avatarUrl ?? ''} alt="" className="h-32 w-32 rounded-full bg-calm-lavender" draggable={false} />
      <span className="text-2xl font-semibold">{avatar.firstName}</span>
    </button>
  );
}

export function PictureLogin() {
  const { user, loginChild } = useAuth();
  const navigate = useNavigate();
  const [avatars, setAvatars] = useState<Avatar[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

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
    <div className="flex min-h-full flex-col items-center justify-between px-6 py-10">
      <h1 className="text-3xl font-semibold text-calm-ink">Who is here today?</h1>

      <div className="flex flex-wrap justify-center gap-6">
        {avatars?.map((a) => <AvatarTile key={a.id} avatar={a} onChoose={choose} />)}
        {/* Fixed-height placeholder while loading, so the layout doesn't jump. */}
        {!avatars && !problem && <div className="h-56" aria-hidden />}
      </div>

      <div className="flex flex-col items-center gap-3">
        {problem && <p className="text-lg text-calm-muted">{problem}</p>}
        <Link to="/staff/login" className="rounded-lg px-4 py-3 text-sm text-calm-muted underline-offset-4 hover:underline">
          Teacher / Admin login
        </Link>
        <SymbolCredit />

      </div>
    </div>
  );
}
