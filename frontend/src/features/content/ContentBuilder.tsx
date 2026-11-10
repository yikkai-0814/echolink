/**
 * Content Builder (Proposal Module 6), for teachers and admins:
 *   - new card from a photo + the teacher's own recordings (MediaRecorder)
 *   - new vocabulary unit
 *   - the shared card library, where recordings can be added or replaced
 *
 * Everything here is data (database rows + uploaded files), so new content
 * never needs a code change (Modifiability).
 */
import { StaffLayout } from '../../components/StaffLayout';
import { CardForm } from './CardForm';
import { UnitForm } from './UnitForm';
import { CardLibrary } from './CardLibrary';
import { useLibrary } from './useLibrary';

export function ContentBuilder() {
  const { library, error, reload } = useLibrary();
  const refresh = () => void reload();

  return (
    <StaffLayout title="Content library" subtitle="Cards, units and recordings shared by all teachers">
      {error && <p className="mb-4 text-calm-muted">{error}</p>}
      {!library && !error && <p className="text-calm-muted">Loading…</p>}
      {library && (
        <>
          <CardForm library={library} onCreated={refresh} />
          <UnitForm onCreated={refresh} />
          <CardLibrary library={library} onChanged={refresh} />
        </>
      )}
    </StaffLayout>
  );
}
