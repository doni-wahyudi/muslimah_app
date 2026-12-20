import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent)] text-[var(--accent-ink)] border border-[var(--accent)] hover:bg-[var(--accent-hover)] active:scale-[0.98]',
  secondary:
    'bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--border-soft)] hover:border-[var(--border-control)] hover:bg-[var(--bg-subtle)] active:scale-[0.98]',
  ghost:
    'bg-transparent text-[var(--accent)] border border-transparent hover:bg-[var(--accent-soft)] underline underline-offset-4',
  danger:
    'bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)] hover:opacity-90 active:scale-[0.98]'
};

export function Button({
  variant = 'primary',
  fullWidth = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--r-btn)] px-4 py-2.5 text-[0.9375rem] font-semibold transition-colors duration-150',
        VARIANT_CLASSES[variant],
        fullWidth ? 'w-full' : '',
        className
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </button>
  );
}
