import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function PaperCard({ children, className = '', ...rest }: CardProps) {
  return (
    <div
      className={[
        'rounded-[var(--r-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-[18px] shadow-[var(--shadow-card)]',
        className
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}

/**
 * Safa identity motif: gentle Mihrab-arched top framing for the daily greeting and prayer strip.
 */
export function MihrabCard({ children, className = '', ...rest }: CardProps) {
  return (
    <div
      className={[
        'relative overflow-hidden rounded-t-[26px] rounded-b-[var(--r-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-[18px] pb-[18px] pt-5 shadow-[var(--shadow-card)]',
        className
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <svg
        className="pointer-events-none absolute left-1/2 top-0 h-[18px] w-[180px] -translate-x-1/2 text-[var(--accent)] opacity-45"
        viewBox="0 0 180 18"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M10 16C45 2 135 2 170 16"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      {children}
    </div>
  );
}
