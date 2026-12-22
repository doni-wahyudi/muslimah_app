import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, CaretLeft, CaretRight, MoonStars } from '@phosphor-icons/react';
import { db } from '@/db/db';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { getActiveHaidCycle } from './haidService';
import { formatDateIndo, formatDateShortIndo, parseDateKey, toDateKey } from '@/utils/date';
import {
  buildHijriMonthGrid,
  formatHijriPartsLabel,
  getDayFastingInfo,
  getHijriDateParts,
  getRamadanCountdown,
  getUpcomingIslamicHighlights,
  WEEKDAY_LABELS_ID,
  type HijriCalendarCell
} from '@/utils/hijriCalendar';

type CalendarFilter = 'all' | 'ramadan' | 'sunnah' | 'haram';

const FILTER_OPTIONS: Array<{ id: CalendarFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'ramadan', label: 'Ramadan' },
  { id: 'sunnah', label: 'Puasa Sunnah' },
  { id: 'haram', label: 'Haram Puasa' }
];

function matchesFilter(cell: HijriCalendarCell, filter: CalendarFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'ramadan') return cell.fasting.primaryKind === 'ramadan';
  if (filter === 'haram') return cell.fasting.primaryKind === 'haram';
  return (
    cell.fasting.primaryKind === 'sunnah_utama' || cell.fasting.primaryKind === 'sunnah_pekanan'
  );
}

export function KalenderTab() {
  const navigate = useNavigate();
  const todayKey = toDateKey();
  const todayDate = parseDateKey(todayKey);

  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [filter, setFilter] = useState<CalendarFilter>('all');

  const haidCycles = useLiveQuery(() =>
    db.haidCycles.filter((c) => c.deletedAt === null).toArray()
  );
  const haidActive = Boolean(haidCycles && getActiveHaidCycle(haidCycles));

  const grid = useMemo(
    () => buildHijriMonthGrid(viewYear, viewMonth, todayKey),
    [viewYear, viewMonth, todayKey]
  );
  const countdown = useMemo(() => getRamadanCountdown(todayKey), [todayKey]);
  const highlights = useMemo(() => getUpcomingIslamicHighlights(todayKey, 4), [todayKey]);

  const selectedDate = parseDateKey(selectedDateKey);
  const selectedHijri = useMemo(() => getHijriDateParts(selectedDate), [selectedDateKey]);
  const selectedFasting = useMemo(
    () => getDayFastingInfo(selectedDate, selectedHijri),
    [selectedDateKey, selectedHijri]
  );

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1, 12, 0, 0);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToDateKey = (targetKey: string) => {
    const dt = parseDateKey(targetKey);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
    setSelectedDateKey(targetKey);
  };

  const handleSelectCell = (cell: HijriCalendarCell) => {
    setSelectedDateKey(cell.dateKey);
    if (!cell.inCurrentMonth) {
      setViewYear(cell.gregorianYear);
      setViewMonth(cell.gregorianMonth);
    }
  };

  const isSelectedFastingDay =
    selectedFasting.primaryKind === 'ramadan' ||
    selectedFasting.primaryKind === 'sunnah_utama' ||
    selectedFasting.primaryKind === 'sunnah_pekanan';

  return (
    <div className="safa-page-enter space-y-4">
      {/* Compact Ramadan Countdown Strip */}
      {countdown && (
        <div
          role="status"
          aria-label="Hitung mundur Ramadan"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--r-card)] border border-[var(--warning)]/35 bg-[var(--warning-soft)] px-3.5 py-2.5 text-sm"
        >
          <span className="inline-flex items-center gap-2 font-semibold text-[var(--warning)]">
            <MoonStars size={18} weight="duotone" aria-hidden="true" />
            <span>{countdown.label}</span>
          </span>
          {countdown.phase === 'upcoming' && countdown.targetDateKey ? (
            <button
              type="button"
              onClick={() => jumpToDateKey(countdown.targetDateKey!)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-[var(--r-tag)] border border-[var(--warning)]/40 bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--warning)] transition-colors hover:bg-[var(--bg-canvas)]"
            >
              <span>Lihat 1 Ramadan</span>
              <span className="tabular text-[var(--ink-muted)]">
                ({formatDateShortIndo(countdown.targetDateKey)})
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => jumpToDateKey(todayKey)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-[var(--r-tag)] border border-[var(--warning)]/40 bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--warning)]"
            >
              Bulan Suci Berlangsung
            </button>
          )}
        </div>
      )}

      {/* Main Hijri Calendar Card */}
      <PaperCard className="p-3.5 sm:p-5">
        {/* Month Header & Controls */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display m-0 text-[1.15rem] font-semibold leading-tight">
              {grid.monthTitle}
            </h2>
            {grid.hijriSpanLabel && (
              <span className="mt-0.5 block text-xs font-semibold text-[var(--sage)]">
                {grid.hijriSpanLabel}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
            >
              <CaretLeft size={18} aria-hidden="true" />
            </button>
            <Button variant="secondary" onClick={() => jumpToDateKey(todayKey)}>
              Hari Ini
            </Button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Bulan berikutnya"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[var(--r-input)] border border-[var(--border-control)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]"
            >
              <CaretRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div
          role="group"
          aria-label="Filter penanda puasa di kalender"
          className="mb-3 flex flex-wrap items-center gap-1.5"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(opt.id)}
                className={[
                  'min-h-[34px] rounded-[var(--r-tag)] border px-2.5 py-1 text-xs font-semibold transition-colors',
                  active
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-muted)] hover:border-[var(--border-control)] hover:text-[var(--ink-primary)]'
                ].join(' ')}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Weekday Headers */}
        <div className="mb-1 grid grid-cols-7 gap-1 text-center sm:gap-1.5" aria-hidden="true">
          {WEEKDAY_LABELS_ID.map((day) => (
            <div
              key={day}
              className={[
                'py-1 text-[0.72rem] font-semibold',
                day === 'Sen' || day === 'Kam' ? 'text-[var(--sage)]' : 'text-[var(--ink-muted)]'
              ].join(' ')}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div
          role="grid"
          aria-label={`Kalender Hijriah ${grid.monthTitle}`}
          className="grid grid-cols-7 gap-1 sm:gap-1.5"
        >
          {grid.cells.map((cell) => {
            const isSelected = cell.dateKey === selectedDateKey;
            const kind = cell.fasting.primaryKind;
            const dimmedByFilter = filter !== 'all' && !matchesFilter(cell, filter);
            const hasWeeklyBadge = cell.fasting.badges.some(
              (b) => b.id === 'senin' || b.id === 'kamis'
            );
            const isNewHijriMonth = cell.hijri?.day === 1;

            const surfaceClass =
              kind === 'ramadan'
                ? 'bg-[var(--warning-soft)] border-[var(--warning)]/45'
                : kind === 'haram'
                  ? 'bg-[var(--danger-soft)] border-[var(--danger)]/40'
                  : kind === 'sunnah_utama'
                    ? 'bg-[var(--sage-soft)] border-[var(--sage)]/45'
                    : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:bg-[var(--bg-canvas)]';

            const ariaSummary = [
              formatDateIndo(parseDateKey(cell.dateKey)),
              cell.hijri ? formatHijriPartsLabel(cell.hijri) : '',
              ...cell.fasting.badges.map((b) => b.shortLabel)
            ]
              .filter(Boolean)
              .join(', ');

            return (
              <button
                key={cell.dateKey}
                type="button"
                role="gridcell"
                aria-selected={isSelected}
                aria-label={ariaSummary}
                onClick={() => handleSelectCell(cell)}
                className={[
                  'relative flex min-h-[54px] flex-col items-center justify-between rounded-[var(--r-input)] border px-0.5 py-1.5 text-center transition-colors sm:min-h-[66px] sm:py-2',
                  surfaceClass,
                  isSelected
                    ? '!border-[var(--accent)] ring-1 ring-[var(--accent)]'
                    : '',
                  !cell.inCurrentMonth ? 'opacity-40' : '',
                  cell.inCurrentMonth && dimmedByFilter ? 'opacity-30' : ''
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <span
                  className={[
                    'tabular inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1 text-[0.84rem] font-semibold leading-none sm:text-[0.9rem]',
                    cell.isToday
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : kind === 'ramadan'
                        ? 'text-[var(--warning)]'
                        : kind === 'haram'
                          ? 'text-[var(--danger)]'
                          : 'text-[var(--ink-primary)]'
                  ].join(' ')}
                >
                  {cell.gregorianDay}
                </span>

                <span
                  className={[
                    'tabular max-w-full truncate text-[0.65rem] leading-tight sm:text-[0.7rem]',
                    isNewHijriMonth
                      ? 'font-bold text-[var(--accent)]'
                      : 'text-[var(--ink-muted)]'
                  ].join(' ')}
                >
                  {cell.hijri
                    ? isNewHijriMonth
                      ? `${cell.hijri.day} ${cell.hijri.monthShort}`
                      : cell.hijri.day
                    : ''}
                </span>

                {/* Marker Dots */}
                <span className="flex h-[7px] items-center justify-center gap-1" aria-hidden="true">
                  {kind === 'ramadan' && (
                    <span className="h-[6px] w-[6px] rounded-full bg-[var(--warning)]" />
                  )}
                  {kind === 'haram' && (
                    <span className="h-[6px] w-[6px] rounded-full bg-[var(--danger)]" />
                  )}
                  {kind === 'sunnah_utama' && (
                    <span className="h-[6px] w-[6px] rounded-full bg-[var(--sage)]" />
                  )}
                  {hasWeeklyBadge && kind === 'sunnah_utama' && (
                    <span className="h-[5px] w-[5px] rounded-full border border-[var(--sage)] bg-transparent" />
                  )}
                  {kind === 'sunnah_pekanan' && (
                    <span className="h-[5px] w-[5px] rounded-full bg-[var(--sage)]" />
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {/* Legend & Monthly Stats */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--ink-muted)]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm border border-[var(--warning)]/50 bg-[var(--warning-soft)]"
                aria-hidden="true"
              />
              Ramadan ({grid.stats.ramadanDays})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm border border-[var(--sage)]/50 bg-[var(--sage-soft)]"
                aria-hidden="true"
              />
              Ayyamul Bidh / Utama ({grid.stats.sunnahUtamaDays})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--sage)]" aria-hidden="true" />
              Senin &amp; Kamis ({grid.stats.seninKamisDays})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm border border-[var(--danger)]/50 bg-[var(--danger-soft)]"
                aria-hidden="true"
              />
              Haram Puasa ({grid.stats.haramDays})
            </span>
          </div>
        </div>
      </PaperCard>

      {/* Selected Date Detail Card */}
      <PaperCard className="p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="block text-xs font-medium text-[var(--ink-muted)]">
              Detail Tanggal Dipilih
            </span>
            <h3 className="font-display m-0 mt-0.5 text-[1.08rem] font-semibold">
              {formatDateIndo(selectedDate)}
            </h3>
            {selectedHijri && (
              <p className="mb-0 mt-0.5 text-sm font-semibold text-[var(--sage)]">
                {formatHijriPartsLabel(selectedHijri)}
                {selectedFasting.specialOccasion ? ` \u00B7 ${selectedFasting.specialOccasion}` : ''}
              </p>
            )}
          </div>

          {selectedFasting.primaryKind === 'none' && !selectedFasting.isSyawalSeason && (
            <StatusTag tone="soon" showIcon={false}>
              Hari biasa
            </StatusTag>
          )}
        </div>

        {selectedFasting.badges.length > 0 && (
          <div className="mt-3 space-y-2">
            {selectedFasting.badges.map((badge) => (
              <div
                key={badge.id}
                className={[
                  'rounded-[var(--r-input)] border px-3 py-2.5 text-xs leading-relaxed sm:text-sm',
                  badge.kind === 'ramadan'
                    ? 'border-[var(--warning)]/40 bg-[var(--warning-soft)]'
                    : badge.kind === 'haram'
                      ? 'border-[var(--danger)]/40 bg-[var(--danger-soft)]'
                      : 'border-[var(--sage)]/35 bg-[var(--sage-soft)]'
                ].join(' ')}
              >
                <strong
                  className={
                    badge.kind === 'ramadan'
                      ? 'text-[var(--warning)]'
                      : badge.kind === 'haram'
                        ? 'text-[var(--danger)]'
                        : 'text-[var(--sage)]'
                  }
                >
                  {badge.label}
                </strong>
                <p className="mb-0 mt-0.5 text-xs text-[var(--ink-primary)]">{badge.note}</p>
              </div>
            ))}
          </div>
        )}

        {selectedFasting.isSyawalSeason && (
          <div className="mt-3 rounded-[var(--r-input)] border border-[var(--calm)]/35 bg-[var(--calm-soft)] px-3 py-2 text-xs leading-relaxed text-[var(--ink-primary)] sm:text-sm">
            <strong className="text-[var(--calm)]">Bulan Syawal:</strong> Dapat memilih 6 hari di
            bulan ini untuk menunaikan puasa sunnah Syawal (berurutan maupun terpisah).
          </div>
        )}

        {haidActive && isSelectedFastingDay && (
          <div
            role="status"
            className="mt-3 rounded-[var(--r-input)] border border-[var(--sage)]/40 bg-[var(--bg-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--ink-primary)]"
          >
            <strong className="text-[var(--sage)]">Mode Haid sedang aktif.</strong> Puasa dijeda
            sementara selama masa udzur.
            {selectedFasting.primaryKind === 'ramadan' &&
              ' Jangan lupa catat jumlah hari untuk qadha di menu Tantangan & Qadha.'}
          </div>
        )}

        <div className="mt-3.5 flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-3">
          <Button variant="secondary" onClick={() => navigate('/ibadah?tab=doa')}>
            Buka Doa &amp; Dzikir
          </Button>
          {(selectedFasting.primaryKind === 'ramadan' || haidActive) && (
            <Button variant="ghost" onClick={() => navigate('/tantangan?tab=qadha')}>
              <span>Cek Qadha Puasa</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Button>
          )}
        </div>
      </PaperCard>

      {/* Upcoming Milestones */}
      {highlights.length > 0 && (
        <PaperCard className="p-4 sm:p-5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-display m-0 text-[1.02rem] font-semibold">
              Tanggal Penting Terdekat
            </h3>
            <span className="text-xs text-[var(--ink-muted)]">Ketuk untuk melihat</span>
          </div>
          <ul className="ruled-list">
            {highlights.map((item) => (
              <li key={`${item.dateKey}-${item.title}`} className="ruled-item">
                <button
                  type="button"
                  onClick={() => jumpToDateKey(item.dateKey)}
                  className="flex min-h-[48px] w-full items-center justify-between gap-2 border-0 bg-transparent px-0 py-2 text-left transition-colors hover:text-[var(--accent)]"
                >
                  <div className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{item.title}</span>
                    <span className="tabular block text-xs text-[var(--ink-muted)]">
                      {formatDateShortIndo(item.dateKey)} &middot; {item.hijriLabel}
                    </span>
                  </div>
                  <StatusTag
                    tone={
                      item.kind === 'ramadan'
                        ? 'warn'
                        : item.kind === 'haram'
                          ? 'over'
                          : 'safe'
                    }
                    showIcon={false}
                  >
                    {item.daysFromToday === 0 ? 'Hari ini' : `${item.daysFromToday} hr lagi`}
                  </StatusTag>
                </button>
              </li>
            ))}
          </ul>
          <p className="mb-0 mt-3 text-[0.72rem] leading-relaxed text-[var(--ink-muted)]">
            Estimasi tanggal Hijriah menggunakan kalender Umm al-Qura dan dapat berbeda &plusmn;1
            hari mengikuti hasil rukyatul hilal / sidang isbat setempat.
          </p>
        </PaperCard>
      )}
    </div>
  );
}
