/**
 * "Learn" entry: choose a vocabulary unit. With only one assigned unit (Adam
 * has Fruit) the child goes straight into the session, with no extra choice.
 */
import { Navigate, useNavigate } from 'react-router-dom';
import { useProfile } from '../../app/ProfileProvider';
import { CalmButton } from '../../components/CalmButton';
import { ChildTopBar } from '../../components/ChildTopBar';
import { HoldButton } from '../../components/HoldButton';
import { HomeIcon } from '../../components/icons';
import { audioService } from '../../services/audioService';

export function UnitPicker() {
  const { bundle } = useProfile();
  const navigate = useNavigate();
  const units = bundle.units.filter((u) => u.cards.length > 0);

  if (units.length === 1) return <Navigate to={`/child/learn/${units[0].id}`} replace />;

  return (
    <div className="flex h-full flex-col">
      <ChildTopBar start={<HoldButton onHold={() => navigate('/child')} label="Hold for home" hint="Hold to go home" icon={<HomeIcon className="h-7 w-7" />} />} />
      <main className="child-gutter flex flex-1 flex-col items-center justify-center gap-8 pb-8">
        {units.length === 0 && <p className="text-3xl font-bold text-calm-muted">No lessons yet. Your teacher will add one.</p>}
        <div className="flex flex-wrap justify-center gap-8">
          {units.map((u) => (
            <CalmButton
              key={u.id}
              variant="soft"
              className="flex h-72 w-72 flex-col items-center justify-center gap-4 rounded-big! bg-calm-mint! text-4xl! font-extrabold!"
              onTap={() => {
                audioService.unlock();
                navigate(`/child/learn/${u.id}`);
              }}
            >
              <img src={u.cards[0].imageUrl} alt="" className="h-36 w-36 object-contain" />
              {u.name}
            </CalmButton>
          ))}
        </div>
      </main>
    </div>
  );
}
