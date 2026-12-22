import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '@/db/db';
import { ensureInitialData } from '@/db/seed';
import { parseDateKey } from '@/utils/date';
import {
  buildHijriMonthGrid,
  formatHijriPartsLabel,
  getDayFastingInfo,
  getHijriDateParts,
  getRamadanCountdown,
  getUpcomingIslamicHighlights
} from '@/utils/hijriCalendar';
import App from '@/App';

describe('Hijri Calendar & Ramadan Countdown Utilities', () => {
  it('converts Gregorian dates to Hijri parts with Bahasa Indonesia names', () => {
    const dec22 = getHijriDateParts(parseDateKey('2026-12-22'));
    expect(dec22).toMatchObject({ day: 13, month: 7, year: 1448, monthName: 'Rajab' });
    expect(formatHijriPartsLabel(dec22)).toBe('13 Rajab 1448 H');

    const ramadan1 = getHijriDateParts(parseDateKey('2027-02-08'));
    expect(ramadan1).toMatchObject({ day: 1, month: 9, year: 1448, monthName: 'Ramadan' });
  });

  it('applies fiqh precedence for Ramadan, Haram, Sunnah Utama, and Senin/Kamis', () => {
    // 2027-02-08 is Monday AND 1 Ramadan -> Ramadan overrides Senin
    const ramadanMonday = getDayFastingInfo(parseDateKey('2027-02-08'));
    expect(ramadanMonday.primaryKind).toBe('ramadan');
    expect(ramadanMonday.badges).toHaveLength(1);
    expect(ramadanMonday.badges[0].id).toBe('ramadan');

    // 2027-03-09 is 1 Syawal (Idul Fitri) -> Haram
    const eidFitri = getDayFastingInfo(parseDateKey('2027-03-09'));
    expect(eidFitri.primaryKind).toBe('haram');
    expect(eidFitri.specialOccasion).toBe('Idul Fitri');

    // 2027-03-10 is 2 Syawal -> Syawal season flag active
    const syawal2 = getDayFastingInfo(parseDateKey('2027-03-10'));
    expect(syawal2.isSyawalSeason).toBe(true);

    // 2027-05-15 is 9 Dzulhijjah -> Puasa Arafah
    const arafah = getDayFastingInfo(parseDateKey('2027-05-15'));
    expect(arafah.primaryKind).toBe('sunnah_utama');
    expect(arafah.badges.some((b) => b.id === 'arafah')).toBe(true);

    // 2027-05-17 is Monday AND 11 Dzulhijjah (Tasyrik) -> Haram overrides Senin
    const tasyrikMonday = getDayFastingInfo(parseDateKey('2027-05-17'));
    expect(tasyrikMonday.primaryKind).toBe('haram');
    expect(tasyrikMonday.badges).toHaveLength(1);

    // 2027-05-19 is 13 Dzulhijjah (Tasyrik) -> Haram overrides Ayyamul Bidh
    const tasyrik13 = getDayFastingInfo(parseDateKey('2027-05-19'));
    expect(tasyrik13.primaryKind).toBe('haram');
    expect(tasyrik13.specialOccasion).toBe('Hari Tasyrik');

    // 2027-06-14 is Monday AND 9 Muharram (Tasua) -> both badges returned
    const tasuaMonday = getDayFastingInfo(parseDateKey('2027-06-14'));
    expect(tasuaMonday.primaryKind).toBe('sunnah_utama');
    expect(tasuaMonday.badges.map((b) => b.id)).toEqual(['tasua', 'senin']);

    // 2027-06-15 is 10 Muharram (Asyura)
    const asyura = getDayFastingInfo(parseDateKey('2027-06-15'));
    expect(asyura.badges.some((b) => b.id === 'asyura')).toBe(true);
  });

  it('computes Ramadan countdown both before and during Ramadan', () => {
    const upcoming = getRamadanCountdown('2026-12-22');
    expect(upcoming).not.toBeNull();
    expect(upcoming?.phase).toBe('upcoming');
    expect(upcoming?.hijriYear).toBe(1448);
    expect(upcoming?.daysRemaining).toBe(48);
    expect(upcoming?.targetDateKey).toBe('2027-02-08');
    expect(upcoming?.shortLabel).toBe('Ramadan 48 hr lagi');

    const active = getRamadanCountdown('2027-02-12');
    expect(active).not.toBeNull();
    expect(active?.phase).toBe('active');
    expect(active?.dayOfRamadan).toBe(5);
    expect(active?.label).toBe('Ramadan hari ke-5');
  });

  it('builds a Monday-first month grid with accurate fasting stats', () => {
    const feb2027 = buildHijriMonthGrid(2027, 1, '2027-02-08');
    expect(feb2027.monthTitle).toMatch(/Februari 2027/i);
    expect(feb2027.cells.length % 7).toBe(0);
    // 2027-02-08 to 2027-02-28 = 21 Ramadan days inside February 2027
    expect(feb2027.stats.ramadanDays).toBe(21);
    expect(feb2027.hijriSpanLabel).toMatch(/Syakban.*Ramadan/i);
  });

  it('lists upcoming milestones without mislabeling 13 Dzulhijjah as Ayyamul Bidh', () => {
    const highlights = getUpcomingIslamicHighlights('2027-05-10', 4);
    expect(highlights.some((h) => h.title === 'Puasa Arafah')).toBe(true);
    expect(highlights.some((h) => h.title === 'Hari Raya Idul Adha')).toBe(true);
    expect(highlights.some((h) => h.title.includes('Ayyamul Bidh Dzulhijjah'))).toBe(false);
  });
});

describe('Hijri Calendar & Ramadan Countdown UI Integration', () => {
  beforeEach(async () => {
    await db.preferences.clear();
    await db.moduleEntitlements.clear();
    await db.haidCycles.clear();
    await ensureInitialData();
  });

  it('shows a small Ramadan countdown pill on Beranda and opens Kalender Hijriah on click', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');

    render(<App />);
    const countdownBtn = await screen.findByRole('button', {
      name: /Ketuk untuk membuka Kalender Hijriah/i
    });
    expect(countdownBtn).toBeInTheDocument();

    await user.click(countdownBtn);

    expect(
      await screen.findByRole('status', { name: /Hitung mundur Ramadan/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: /Kalender Hijriah/i })).toBeInTheDocument();
  });

  it('jumps to 1 Ramadan when clicking the shortcut button in Kalender Hijriah', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/rencana?tab=kalender');

    render(<App />);
    const jumpBtn = await screen.findByRole('button', { name: /Lihat 1 Ramadan/i });
    await user.click(jumpBtn);

    expect(await screen.findByText(/Puasa Ramadan \(Hari ke-1\)/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /^Februari 2027$/i })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: /8 Februari 2027/i })
    ).toBeInTheDocument();
  });
});
