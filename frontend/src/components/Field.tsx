import { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, useId } from 'react';

const CONTROL =
  'w-full rounded-xl border-2 bg-paper px-4 py-3 text-base text-ink placeholder:text-ink-soft/70 focus-visible:border-forest';

interface Common {
  label: string;
  error?: string;
  /** Hide the label visually but keep it for screen readers. */
  hideLabel?: boolean;
}

function Wrapper({ id, label, error, hideLabel, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block font-bold'}>{label}</label>
      {children}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-vermilion-700">{error}</p>}
    </div>
  );
}

export function TextField({ label, error, hideLabel, ...input }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hideLabel={hideLabel}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${CONTROL} ${error ? 'border-vermilion-600' : 'border-line'}`}
        {...input}
      />
    </Wrapper>
  );
}

export function SelectField({ label, error, hideLabel, children, ...select }: Common & SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <Wrapper id={id} label={label} error={error} hideLabel={hideLabel}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${CONTROL} ${error ? 'border-vermilion-600' : 'border-line'}`}
        {...select}
      >
        {children}
      </select>
    </Wrapper>
  );
}
