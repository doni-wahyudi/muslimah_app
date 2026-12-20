import type { ReactNode } from 'react';

interface FormFieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
}

export function FormField({ id, label, hint, error, children }: FormFieldProps) {
  return (
    <div className="mb-3.5">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-[var(--ink-primary)]">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p className="mt-1 text-xs text-[var(--ink-muted)]">{hint}</p>
      )}
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-semibold text-[var(--danger)]">
          {error}
        </p>
      )}
    </div>
  );
}

export const INPUT_CLASS =
  'w-full min-h-[44px] rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)] px-3 py-2.5 text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]';
