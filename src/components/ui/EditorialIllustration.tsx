import { useState } from 'react';
import { Pause, Play } from '@phosphor-icons/react';

interface EditorialIllustrationProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
  ambientMotion?: boolean;
  className?: string;
}

/**
 * Transparent-background 2D anime/cartoon illustration component.
 * Floats seamlessly onto both Light (Kertas Hangat) and Dark (Malam Teduh) cards
 * with explicit intrinsic dimensions (R-40) and an accessible Pause control when animated (R-39).
 */
export function EditorialIllustration({
  src,
  alt,
  width,
  height,
  priority = false,
  ambientMotion = false,
  className = ''
}: EditorialIllustrationProps) {
  const [paused, setPaused] = useState(false);

  return (
    <div className={['relative flex flex-col items-center', className].filter(Boolean).join(' ')}>
      <div
        className={[
          'safa-vignette w-full',
          ambientMotion && !paused ? 'safa-anime-alive' : ''
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding={priority ? 'sync' : 'async'}
          className="safa-sticker-img block h-full w-full object-contain"
        />
      </div>

      {ambientMotion && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          aria-label={paused ? 'Putar animasi ilustrasi Safa' : 'Jeda animasi ilustrasi Safa'}
          className="mt-1 inline-flex min-h-[32px] items-center gap-1 rounded-[var(--r-tag)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 text-[0.72rem] font-medium text-[var(--ink-muted)] hover:border-[var(--border-control)] hover:text-[var(--ink-primary)]"
        >
          {paused ? (
            <>
              <Play size={12} weight="fill" aria-hidden="true" />
              <span>Putar gerak</span>
            </>
          ) : (
            <>
              <Pause size={12} weight="fill" aria-hidden="true" />
              <span>Jeda gerak</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
