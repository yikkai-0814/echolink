/**
 * "Learn" entry: choose a vocabulary unit. With only one assigned unit (Adam
 * has Fruit) the child goes straight into the session, with no extra choice.
 */
import { Navigate, useNavigate } from 'react-router-dom';
import { useProfile } from '../../app/ProfileProvider';
import { CalmButton } from '../../components/CalmButton';
import { audioService } from '../../services/audioService';

export function UnitPicker() {
  const { bundle } = useProfile();
  const navigate = useNavigate();
  const units = bundle.units.filter((u) => u.cards.length > 0);

  if (units.length === 1) return <Navigate to={`/child/learn/${units[0].id}`} replace />;

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-8 px-6">
      {units.length === 0 && <p className="text-2xl text-calm-muted">No lessons yet. Your teacher will add one.</p>}
      <div className="flex flex-wrap justify-center gap-8">
        {units.map((u) => (
          <CalmButton
            key={u.id}
            variant="soft"
            className="flex h-56 w-56 flex-col items-center justify-center gap-3 rounded-big! bg-calm-mint! text-3xl"
            onTap={() => {
              audioService.unlock();
              navigate(`/child/learn/${u.id}`);
            }}
          >
            <img src={u.cards[0].imageUrl} alt="" className="h-28 w-28 object-contain" />
            {u.name}
          </CalmButton>
        ))}
      </div>
      <CalmButton variant="quiet" onTap={() => navigate('/child')}>
        Home
      </CalmButton>
    </div>
  );
}
