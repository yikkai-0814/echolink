/** A card's names and where it goes: the same fields for a new card and for "Edit card". */
import { Field, inputClass } from '../../components/staffUi';
import type { Library } from './contentTypes';

export interface CardFieldValues {
  labelEn: string;
  labelMs: string;
  folderId: string;
  /** '' = Talk only. */
  unitId: string;
}

export function cardFormData(v: CardFieldValues): FormData {
  const form = new FormData();
  form.append('labelEn', v.labelEn.trim());
  form.append('labelMs', v.labelMs.trim());
  form.append('folderId', v.folderId);
  form.append('unitId', v.unitId);
  return form;
}

export function CardFields({ library, value, onChange }: { library: Library; value: CardFieldValues; onChange(value: CardFieldValues): void }) {
  const set = (key: keyof CardFieldValues) => (e: { target: { value: string } }) => onChange({ ...value, [key]: e.target.value });
  return (
    <div className="grid items-start gap-4 sm:grid-cols-2">
      <Field label="Name (English)">
        <input className={inputClass} value={value.labelEn} onChange={set('labelEn')} required maxLength={40} placeholder="water bottle" />
      </Field>
      <Field label="Name (Bahasa Melayu)" hint="Optional">
        <input className={inputClass} value={value.labelMs} onChange={set('labelMs')} maxLength={40} placeholder="botol air" />
      </Field>
      <Field label="Category in Talk">
        <select className={inputClass} value={value.folderId} onChange={set('folderId')} required>
          {library.folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nameEn}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Unit in Learn">
        <select className={inputClass} value={value.unitId} onChange={set('unitId')}>
          <option value="">Talk only, no unit</option>
          {library.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.nameEn}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}
