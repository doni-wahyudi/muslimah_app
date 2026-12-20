import type { SafaModuleDefinition } from './registry';

export interface ModuleToneStyle {
  badge: string;
  barAccent: string;
  iconColor: string;
}

/**
 * Consistent soft tonal identity per module across Home Launcher, Mobile Header,
 * SideNav active pill, and Desktop ModuleGate context strip.
 */
export const MODULE_TONE_STYLES: Record<SafaModuleDefinition['tileTone'], ModuleToneStyle> = {
  sage: {
    badge: 'bg-[var(--sage-soft)] text-[var(--sage)] border border-[var(--sage)]/25',
    barAccent: 'border-l-[3px] border-l-[var(--sage)]',
    iconColor: 'text-[var(--sage)]'
  },
  accent: {
    badge: 'bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/25',
    barAccent: 'border-l-[3px] border-l-[var(--accent)]',
    iconColor: 'text-[var(--accent)]'
  },
  warm: {
    badge: 'bg-[var(--warning-soft)] text-[var(--warning)] border border-[var(--warning)]/25',
    barAccent: 'border-l-[3px] border-l-[var(--warning)]',
    iconColor: 'text-[var(--warning)]'
  },
  neutral: {
    badge: 'bg-[var(--bg-subtle)] text-[var(--ink-primary)] border border-[var(--border-soft)]',
    barAccent: 'border-l-[3px] border-l-[var(--border-control)]',
    iconColor: 'text-[var(--ink-primary)]'
  }
};
