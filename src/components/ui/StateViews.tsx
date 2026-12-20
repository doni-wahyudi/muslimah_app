import type { ReactNode } from 'react';
import { PaperCard } from './Card';
import { Button } from './Button';
import { StatusTag } from './StatusTag';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryAction?: ReactNode;
  illustration?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryAction,
  illustration
}: EmptyStateProps) {
  return (
    <PaperCard className="mx-auto my-2 max-w-[520px] py-7 text-center">
      {illustration && <div className="mx-auto mb-4 max-w-[240px]">{illustration}</div>}
      <StatusTag tone="soon">Belum ada catatan</StatusTag>
      <h2 className="font-display mb-2 mt-3 text-[1.18rem] font-semibold">{title}</h2>
      <p className="mx-auto mb-5 max-w-[40ch] text-sm text-[var(--ink-muted)]">{description}</p>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {actionLabel && onAction && (
          <Button variant="primary" onClick={onAction}>
            {actionLabel}
          </Button>
        )}
        {secondaryAction}
      </div>
    </PaperCard>
  );
}

interface LoadingSkeletonProps {
  label: string;
}

export function LoadingSkeleton({ label }: LoadingSkeletonProps) {
  return (
    <PaperCard aria-busy="true" aria-live="polite">
      <p className="mb-3.5 mt-0 text-sm text-[var(--ink-muted)]">{label}</p>
      <div className="mb-3 h-10 w-full rounded-[var(--r-input)] bg-[var(--bg-subtle)]" />
      <div className="mb-2.5 h-3.5 w-3/4 rounded bg-[var(--bg-subtle)]" />
      <div className="mb-2.5 h-3.5 w-full rounded bg-[var(--bg-subtle)]" />
      <div className="h-3.5 w-2/5 rounded bg-[var(--bg-subtle)]" />
    </PaperCard>
  );
}

interface ErrorStateProps {
  title: string;
  description: string;
  onRetry?: () => void;
}

export function ErrorState({ title, description, onRetry }: ErrorStateProps) {
  return (
    <PaperCard role="alert" className="mx-auto my-2 max-w-[520px] py-7 text-center">
      <StatusTag tone="over">Terjadi kendala</StatusTag>
      <h2 className="font-display mb-2 mt-3 text-[1.18rem] font-semibold">{title}</h2>
      <p className="mx-auto mb-5 max-w-[40ch] text-sm text-[var(--ink-muted)]">{description}</p>
      {onRetry && (
        <Button variant="primary" onClick={onRetry}>
          Coba Muat Ulang
        </Button>
      )}
    </PaperCard>
  );
}
