import type { ReactNode } from 'react';
import { CheckCircle, Clock, WarningCircle, Info } from '@phosphor-icons/react';

export type StatusTone = 'safe' | 'warn' | 'over' | 'soon';

interface StatusTagProps {
  tone: StatusTone;
  children: ReactNode;
  showIcon?: boolean;
}

const TONE_MAP: Record<StatusTone, string> = {
  safe: 'bg-[var(--sage-soft)] text-[var(--sage)]',
  warn: 'bg-[var(--warning-soft)] text-[var(--warning)]',
  over: 'bg-[var(--danger-soft)] text-[var(--danger)]',
  soon: 'bg-[var(--bg-subtle)] text-[var(--ink-muted)] border border-[var(--border-hairline)]'
};

export function StatusTag({ tone, children, showIcon = true }: StatusTagProps) {
  const Icon =
    tone === 'safe'
      ? CheckCircle
      : tone === 'warn'
        ? Clock
        : tone === 'over'
          ? WarningCircle
          : Info;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[var(--r-tag)] px-2 py-1 text-xs font-semibold ${TONE_MAP[tone]}`}
    >
      {showIcon && <Icon size={14} weight="bold" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
