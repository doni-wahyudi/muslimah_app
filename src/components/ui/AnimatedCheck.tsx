interface AnimatedCheckProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
}

/**
 * Accessible "Tanda Syukur" checkbox with crisp SVG stroke-draw motion on check.
 * Preserves native <input type="checkbox"> keyboard & screen-reader semantics.
 */
export function AnimatedCheck({ id, checked, onChange, ariaLabel }: AnimatedCheckProps) {
  return (
    <span className="relative mt-0.5 inline-flex h-[24px] w-[24px] shrink-0 items-center justify-center">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.checked)}
        className="peer absolute inset-0 z-10 m-0 h-full w-full opacity-0"
      />
      <span
        aria-hidden="true"
        className={[
          'inline-flex h-[22px] w-[22px] items-center justify-center rounded-[7px] border-[1.75px] transition-colors duration-200 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent)]',
          checked
            ? 'safa-check-bloom border-[var(--sage)] bg-[var(--sage)] text-[var(--sage-ink)]'
            : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-transparent'
        ].join(' ')}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path
            d="M3.2 8.4L6.5 11.7L12.8 4.8"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={checked ? 'safa-check-path checked' : 'safa-check-path'}
          />
        </svg>
      </span>
    </span>
  );
}
