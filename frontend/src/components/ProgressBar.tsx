/**
 * Session progress: one soft segment per question, so the child can see how
 * many are left (a predictable start and end).
 */
export function ProgressBar({ total, done }: { total: number; done: number }) {
  return (
    <div className="flex w-full min-w-24 max-w-md gap-2" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={`h-4 flex-1 rounded-full transition-colors duration-500 ${i < done ? 'bg-calm-glow' : 'bg-calm-line'}`}
        />
      ))}
    </div>
  );
}
