/**
 * Student Picture Login (Proposal Module 4): the child taps their own photo
 * (or their own illustrated animal). No typing, no password. Staff use the
 * small link under the card.
 *
 * One centred card: Echo, the question, a short subtitle and big picture
 * tiles. No star counts here: this screen is public, and stars are a
 * personal reward, not something to compare (Proposal Module 7).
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
      className="flex w-56 flex-col items-center gap-3 rounded-big bg-calm-bg p-5 active:shadow-none"
    >
      <ChildAvatar id={avatar.id} avatarUrl={avatar.avatarUrl} className="h-40 w-40 shadow-soft" />
      <span className="text-3xl font-extrabold">{avatar.firstName}</span>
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
    <div className="flex min-h-full flex-col items-center justify-center gap-4 px-6 py-8">
      <section className="flex w-full max-w-4xl flex-col items-center gap-6 rounded-big bg-calm-surface px-8 py-8 shadow-soft">
        <div className="flex items-center gap-4">
          <Mascot size={88} />
          <div>
            <h1 className="text-4xl font-extrabold text-calm-ink">Who is here today?</h1>
            <p className="mt-1 text-2xl font-semibold text-calm-muted">Tap your picture to start</p>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-6">
          {avatars?.map((a) => <AvatarTile key={a.id} avatar={a} onChoose={choose} />)}
          {/* Fixed-height placeholder while loading, so the layout doesn't jump. */}
          {!avatars && !problem && <div className="h-60" aria-hidden />}
        </div>
        {problem && <p className="text-xl text-calm-muted">{problem}</p>}
      </section>

      <div className="flex flex-col items-center gap-1">
        <Link to="/staff/login" className="rounded-lg px-4 py-3 text-sm text-calm-muted underline underline-offset-4">
          Teacher / Admin login
        </Link>
        <SymbolCredit />

      </div>
    </div>
  );
}
