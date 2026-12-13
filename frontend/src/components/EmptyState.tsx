import { ReactNode } from 'react';
import { TicketIcon } from './Icons';

/** Friendly "nothing here" message with an optional next step. */
export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
      <TicketIcon className="mx-auto h-12 w-12 text-line" />
      <h3 className="mt-4 font-display text-2xl font-bold">{title}</h3>
      {children && <p className="mx-auto mt-2 max-w-md text-ink-soft">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-vermilion-600/40 bg-vermilion-600/5 px-6 py-8 text-center">
      <p className="font-bold text-vermilion-700">{message}</p>
      <button type="button" onClick={onRetry} className="mt-4 min-h-11 rounded-xl border border-ink px-5 font-bold hover:bg-ink/5">
        Try again
      </button>
    </div>
  );
}
