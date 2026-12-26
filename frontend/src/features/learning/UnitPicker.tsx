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
      <ChildTopBar start={<HoldButton round onHold={() => navigate('/child')} label="Hold for home" hint="Hold to go home" icon={<HomeIcon className="size-9 stacked:size-7 compact:size-7" />} />} />
      <main className="child-gutter child-bottom flex min-h-0 flex-1 flex-col items-center justify-center gap-8">
        {units.length === 0 && <p className="text-3xl font-bold text-calm-muted">No lessons yet. Your teacher will add one.</p>}
        <div className="flex flex-wrap justify-center gap-[clamp(1rem,3vmin,2rem)]">
          {units.map((u) => (
            <CalmButton
              key={u.id}
              variant="soft"
              // Square tiles sized to the screen: two fit side by side on a small phone.
              className="flex size-[clamp(8rem,min(40vw,38vh),18rem)] flex-col items-center justify-center gap-[6%] rounded-big! bg-calm-mint! px-2! text-[clamp(1.375rem,4vmin,2.25rem)]! leading-tight font-extrabold!"
              onTap={() => {
                audioService.unlock();
                navigate(`/child/learn/${u.id}`);
              }}
            >
              <img src={u.cards[0].imageUrl} alt="" className="size-1/2 object-contain" />
              {u.name}
            </CalmButton>
          ))}
        </div>
      </main>
    </div>
  );
}
