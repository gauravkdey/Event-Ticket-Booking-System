/** Grey ticket-shaped placeholder shown while events load. */
export function EventCardSkeleton() {
  return (
    <div data-testid="skeleton-card" aria-hidden="true" className="grid animate-pulse grid-cols-[1fr_auto] overflow-hidden rounded-2xl border border-edge bg-paper shadow-[0_6px_0_0_var(--color-edge)]">
      <div className="space-y-3 p-6">
        <div className="h-6 w-24 rounded-full bg-edge" />
        <div className="h-7 w-3/4 rounded bg-edge" />
        <div className="h-4 w-1/2 rounded bg-edge" />
        <div className="h-4 w-2/5 rounded bg-edge" />
        <div className="h-1.5 w-full rounded-full bg-edge" />
      </div>
      <div className="flex w-32 flex-col items-center justify-center gap-3 border-l-2 border-dashed border-line p-5 sm:w-40">
        <div className="h-7 w-20 rounded bg-edge" />
        <div className="h-11 w-full rounded-xl bg-edge" />
      </div>
    </div>
  );
}

export function RowSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="animate-pulse space-y-4">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-24 rounded-2xl border border-edge bg-paper" />
      ))}
    </div>
  );
}
