import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '@/db/db';
import type {
  ArisanGroup,
  BusinessEntry,
  HafalanItem,
  HaidCycle,
  KhatamPlan,
  MealPlanEntry,
  PantryItem
} from '@/db/types';
import { getSunnahFastReminder } from '@/utils/sunnahFast';
import { getHaidFiqhInsight } from '@/features/rencana/haidService';
import { calculateKhatamMetrics, isHafalanDueForReview } from '@/features/ibadah/khatamUtils';
import { computeMissingShoppingCandidates } from '@/features/dapur/mealPlanUtils';
import { calculateBusinessSummary, getArisanRoundStats } from '@/features/usaha/usahaUtils';
import { formatRupiahDiscreet } from '@/utils/currency';
import { getTimeOfDayMood } from '@/utils/timeOfDay';
import { calculateDailyPrayers } from '@/utils/prayer';
import App from '@/App';

describe('Muslimah Polish Expansion: Pure Logic Suites', () => {
  it('detects Sunnah Monday/Thursday fasting and suppresses reminder when Mode Haid is active', () => {
    // 2026-12-20 is Sunday -> tomorrow is Monday (Puasa Sunnah Senin)
    const sundayNotice = getSunnahFastReminder('2026-12-20', false);
    expect(sundayNotice).not.toBeNull();
    expect(sundayNotice?.isTomorrow).toBe(true);
    expect(sundayNotice?.name).toMatch(/Senin|Ayyamul Bidh/i);

    // Suppressed when Mode Haid is active
    expect(getSunnahFastReminder('2026-12-20', true)).toBeNull();
  });

  it('flags Shafi-i 15-day maximum haid boundary (possible istihadhah)', () => {
    const active: HaidCycle = {
      id: 'hc-long',
      startDate: '2026-12-01',
      endDate: null,
      isRamadan: false,
      qadhaDaysRecorded: 0,
      notes: null,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      syncStatus: 'local'
    };

    const day7 = getHaidFiqhInsight(active, [active], '2026-12-07');
    expect(day7?.activeDayNumber).toBe(7);
    expect(day7?.exceedsMaxHaidDays).toBe(false);

    const day16 = getHaidFiqhInsight(active, [active], '2026-12-16');
    expect(day16?.activeDayNumber).toBe(16);
    expect(day16?.exceedsMaxHaidDays).toBe(true);
    expect(day16?.guidanceText).toMatch(/istihadhah/i);
  });

  it('calculates Khatam 30-day pace and flags overdue Hafalan Muraja-ah', () => {
    const plan: KhatamPlan = {
      id: 'k1',
      title: 'Khatam 30 Hari',
      targetDays: 30,
      totalPages: 604,
      pagesRead: 151,
      startDate: '2026-12-01',
      isActive: true,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      syncStatus: 'local'
    };
    const m = calculateKhatamMetrics(plan);
    expect(m.percent).toBe(25);
    expect(m.pagesPerDay).toBe(21);
    expect(m.pagesPerPrayer).toBe(5);

    const hafalan: HafalanItem = {
      id: 'h1',
      surahName: 'Al-Mulk',
      ayahRange: '1-30',
      status: 'lancar',
      lastReviewedDate: '2026-12-10',
      reviewCount: 3,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      syncStatus: 'local'
    };
    expect(isHafalanDueForReview(hafalan, '2026-12-12')).toBe(false);
    expect(isHafalanDueForReview(hafalan, '2026-12-20')).toBe(true);
  });

  it('computes missing shopping items from Meal Plan and empty Pantry items without duplicating stock', () => {
    const meals: MealPlanEntry[] = [
      {
        id: 'm1',
        dateKey: '2026-12-20',
        slot: 'siang',
        dishName: 'Sayur bayam & tempe',
        ingredients: ['Bayam', 'Tempe', 'Jagung manis'],
        notes: null,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];
    const pantry: PantryItem[] = [
      {
        id: 'p1',
        name: 'Bayam organik',
        category: 'Sayuran',
        storageLocation: 'Kulkas Bawah',
        quantityLabel: '1 ikat',
        fraction: 'full',
        purchaseDate: '2026-12-19',
        expiredDate: null,
        notes: null,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      },
      {
        id: 'p2',
        name: 'Bawang merah',
        category: 'Bumbu & Rempah',
        storageLocation: 'Lemari Dapur',
        quantityLabel: '0 gr',
        fraction: 'empty',
        purchaseDate: '2026-12-10',
        expiredDate: null,
        notes: null,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        syncStatus: 'local'
      }
    ];

    const missing = computeMissingShoppingCandidates(meals, pantry, []);
    const names = missing.map((c) => c.name);
    expect(names).not.toContain('Bayam'); // already in stock as "Bayam organik"
    expect(names).toContain('Tempe');
    expect(names).toContain('Jagung manis');
    expect(names).toContain('Bawang merah'); // pulled from empty pantry
  });

  it('computes Kas Usaha net profit, trade zakat, and Arisan round totals', () => {
    const entries: BusinessEntry[] = [
      { id: '1', type: 'sale', dateKey: '2026-12-01', amount: 200000000, title: 'Omzet', note: null, createdAt: 1, updatedAt: 1, deletedAt: null, syncStatus: 'local' },
      { id: '2', type: 'cost', dateKey: '2026-12-02', amount: 50000000, title: 'Modal', note: null, createdAt: 2, updatedAt: 2, deletedAt: null, syncStatus: 'local' }
    ];
    const sum = calculateBusinessSummary(entries, 1500000);
    expect(sum.netProfit).toBe(150000000);
    expect(sum.estimatedTradeZakat).toBe(3750000); // 2.5% of 150M (above 127.5M nisab)

    const arisan: ArisanGroup = {
      id: 'a1',
      name: 'Patungan Qurban',
      kind: 'patungan',
      contributionAmount: 500000,
      currentRound: 1,
      currentWinnerName: null,
      members: [
        { id: 'u1', name: 'Aisyah', paidCurrentRound: true, hasWon: false },
        { id: 'u2', name: 'Rahma', paidCurrentRound: true, hasWon: false },
        { id: 'u3', name: 'Fatimah', paidCurrentRound: false, hasWon: false }
      ],
      notes: null,
      createdAt: 1,
      updatedAt: 1,
      deletedAt: null,
      syncStatus: 'local'
    };
    const stats = getArisanRoundStats(arisan);
    expect(stats.paidCount).toBe(2);
    expect(stats.collectedAmount).toBe(1000000);
    expect(stats.targetAmount).toBe(1500000);
  });
});

describe('Muslimah Polish Expansion: UI Integration Flows', () => {
  beforeEach(async () => {
    await db.preferences.clear();
    await db.tasks.clear();
    await db.kajianNotes.clear();
    await db.dzikirLogs.clear();
    await db.businessEntries.clear();
    await db.businessOrders.clear();
    await db.moduleEntitlements.clear();
  });

  it('creates a Catatan Kajian and converts an action point into a Task in Rencana', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/jurnal?tab=kajian');

    render(<App />);
    const openBtn = await screen.findByRole('button', { name: /Tulis Catatan Kajian Pertama/i });
    await user.click(openBtn);
    await user.type(screen.getByLabelText(/Judul \/ tema kajian/i), 'Adab Menjaga Hati');
    await user.type(screen.getByLabelText(/Ringkasan materi/i), 'Perbanyak syukur dan dzikir.');
    await user.type(screen.getByLabelText(/Poin amalan/i), 'Telepon ibu akhir pekan ini');
    await user.click(screen.getByRole('button', { name: /Simpan Catatan Kajian/i }));

    expect(await screen.findByText('Adab Menjaga Hati')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Jadikan Tugas/i }));
    expect(await screen.findByText(/Masuk Tugas/i)).toBeInTheDocument();

    const tasks = await db.tasks.toArray();
    expect(tasks.some((t) => t.title === 'Telepon ibu akhir pekan ini')).toBe(true);
  });

  it('records tasbih taps in /ibadah?tab=tasbih and persists to dzikirLogs', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/ibadah?tab=tasbih');

    render(<App />);
    const tapBtn = await screen.findByRole('button', { name: /Ketuk tasbih Subhanallah/i });
    await user.click(tapBtn);
    await user.click(tapBtn);

    const logs = await db.dzikirLogs.toArray();
    expect(logs.length).toBe(1);
    expect(logs[0].tasbihCount).toBe(2);
  });

  it('creates a customer order in /usaha and marks it Lunas to record sale in Kas Usaha', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/usaha');

    render(<App />);
    const openOrderBtn = await screen.findByRole('button', { name: /Catat Pesanan Pertama/i });
    await user.click(openOrderBtn);

    await user.type(screen.getByLabelText(/Nama pelanggan/i), 'Ibu Nadia');
    await user.type(screen.getByLabelText(/Detail pesanan/i), '2 toples nastar');
    await user.type(screen.getByLabelText(/Total harga/i), '200000');
    await user.click(screen.getByRole('button', { name: /Simpan Pesanan/i }));

    expect(await screen.findByText('Ibu Nadia')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Lunas$/i }));
    expect(await screen.findByText(/Pelunasan pesanan: Ibu Nadia/i)).toBeInTheDocument();
    const entries = await db.businessEntries.toArray();
    expect(entries.some((e) => e.type === 'sale' && e.amount === 200000)).toBe(true);
  });

  it('toggles Mode Hari Berat on Beranda and displays reassuring banner', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');

    render(<App />);
    const btn = await screen.findByRole('button', { name: /Hari Berat\?/i });
    await user.click(btn);

    const banners = await screen.findAllByText(/Mode Hari Berat aktif\./i);
    expect(banners.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/^Mode Hari Berat aktif\.$/i)).toBeInTheDocument();
  });

  it('toggles Discreet Balance Mode on Beranda and masks Rupiah figures', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');

    expect(formatRupiahDiscreet(150000, false)).toBe('Rp 150.000');
    expect(formatRupiahDiscreet(150000, true)).toContain('\u2022');
    expect(getTimeOfDayMood(new Date(2026, 11, 20, 7, 0)).period).toBe('pagi');
    expect(getTimeOfDayMood(new Date(2026, 11, 20, 17, 30)).period).toBe('senja');
    expect(getTimeOfDayMood(new Date(2026, 11, 20, 21, 0)).period).toBe('malam');

    // Adapts using real prayer schedule and supports manual override
    const jakartaSched = calculateDailyPrayers(-6.2088, 106.8456, new Date('2026-12-20T09:00:00+07:00'));
    expect(getTimeOfDayMood(new Date('2026-12-20T09:00:00+07:00'), jakartaSched).period).toBe('pagi');
    expect(getTimeOfDayMood(new Date('2026-12-20T20:30:00+07:00'), jakartaSched).period).toBe('malam');
    expect(getTimeOfDayMood(new Date('2026-12-20T09:00:00+07:00'), jakartaSched, 'malam').period).toBe('malam');

    render(<App />);
    const eyeBtn = await screen.findByRole('button', { name: /Sembunyikan nominal saldo/i });
    await user.click(eyeBtn);

    const masked = await screen.findAllByText(/Rp \u2022\u2022\u2022\u2022\u2022\u2022/);
    expect(masked.length).toBeGreaterThanOrEqual(1);
  });

  it('adjusts Arabic font size in /ibadah and exposes thumb-zone Beranda link in module BottomNav', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/ibadah');

    render(<App />);
    const largeBtn = await screen.findByRole('button', { name: /Huruf Arab besar/i });
    await user.click(largeBtn);
    expect(largeBtn).toHaveAttribute('aria-pressed', 'true');

    const thumbHomeLink = screen.getByRole('link', { name: /Pulang ke Beranda Safa/i });
    expect(thumbHomeLink).toBeInTheDocument();
  });
});
