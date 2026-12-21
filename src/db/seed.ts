import { db } from './db';
import type {
  DailyRoutine,
  FinanceCategory,
  UserPreferences,
  Wallet
} from './types';
import { createId } from '@/utils/id';
import { ensureModuleEntitlements, DEFAULT_PINNED_MODULES } from '@/modules/entitlementService';

export const DEFAULT_PREFERENCES: UserPreferences = {
  key: 'profile',
  displayName: 'Sahabat',
  cityId: 'jakarta',
  cityName: 'Jakarta',
  lat: -6.2088,
  lng: 106.8456,
  salaryDay: 25,
  theme: 'light',
  seededStarterRoutines: false,
  pinnedModuleIds: DEFAULT_PINNED_MODULES,
  devUnlockAll: true,
  hideBalances: false,
  arabicFontScale: 'md',
  pinEnabled: false,
  pinHash: null,
  pinUpdatedAt: null,
  updatedAt: Date.now()
};

const STARTER_ROUTINES: Array<
  Pick<
    DailyRoutine,
    'title' | 'altTitle' | 'zone' | 'isPrayerOrFast' | 'targetCount' | 'targetUnit' | 'orderIndex'
  >
> = [
  {
    title: 'Sholat Subuh & Dzikir Pagi',
    altTitle: 'Dzikir Pagi & Doa Ketenangan',
    zone: 'subuh_pagi',
    isPrayerOrFast: true,
    targetCount: null,
    targetUnit: null,
    orderIndex: 0
  },
  {
    title: "Tilawah Al-Qur'an",
    altTitle: 'Menyimak Murottal & Tafsir',
    zone: 'subuh_pagi',
    isPrayerOrFast: true,
    targetCount: 4,
    targetUnit: 'halaman',
    orderIndex: 1
  },
  {
    title: 'Sholat Dzuhur di awal waktu',
    altTitle: 'Istighfar & rehat siang 10 menit',
    zone: 'dzuhur_siang',
    isPrayerOrFast: true,
    targetCount: null,
    targetUnit: null,
    orderIndex: 2
  },
  {
    title: 'Sholat Ashar & Dzikir Petang',
    altTitle: 'Dzikir Petang & Shalawat',
    zone: 'ashar_petang',
    isPrayerOrFast: true,
    targetCount: null,
    targetUnit: null,
    orderIndex: 3
  },
  {
    title: 'Minum air putih',
    altTitle: null,
    zone: 'dzuhur_siang',
    isPrayerOrFast: false,
    targetCount: 8,
    targetUnit: 'gelas',
    orderIndex: 4
  },
  {
    title: 'Evaluasi hari & siapkan rencana esok',
    altTitle: null,
    zone: 'maghrib_malam',
    isPrayerOrFast: false,
    targetCount: null,
    targetUnit: null,
    orderIndex: 5
  }
];

const DEFAULT_WALLETS: Array<Pick<Wallet, 'name' | 'type' | 'note' | 'isDefault' | 'orderIndex'>> = [
  {
    name: 'Dompet Tunai',
    type: 'cash',
    note: 'Belanja harian & uang kecil',
    isDefault: true,
    orderIndex: 0
  },
  {
    name: 'Rekening Bank Syariah',
    type: 'bank',
    note: 'Nafkah, gaji & tabungan utama',
    isDefault: false,
    orderIndex: 1
  },
  {
    name: 'E-Wallet',
    type: 'ewallet',
    note: 'Transportasi & pembayaran tagihan',
    isDefault: false,
    orderIndex: 2
  }
];

const DEFAULT_CATEGORIES: Array<
  Pick<FinanceCategory, 'name' | 'type' | 'scope' | 'orderIndex'>
> = [
  { name: 'Nafkah / Gaji', type: 'income', scope: 'rumah_tangga', orderIndex: 0 },
  { name: 'Usaha / Lepas', type: 'income', scope: 'pribadi', orderIndex: 1 },
  { name: 'Pemasukan Lain', type: 'income', scope: 'pribadi', orderIndex: 2 },
  { name: 'Belanja Dapur', type: 'expense', scope: 'rumah_tangga', orderIndex: 3 },
  { name: 'Tagihan Rumah', type: 'expense', scope: 'rumah_tangga', orderIndex: 4 },
  { name: 'Transportasi', type: 'expense', scope: 'rumah_tangga', orderIndex: 5 },
  { name: 'Pendidikan', type: 'expense', scope: 'rumah_tangga', orderIndex: 6 },
  { name: 'Kesehatan', type: 'expense', scope: 'rumah_tangga', orderIndex: 7 },
  { name: 'Kebutuhan Pribadi', type: 'expense', scope: 'pribadi', orderIndex: 8 },
  { name: 'Sedekah & Infaq', type: 'expense', scope: 'ibadah', orderIndex: 9 },
  { name: 'Zakat', type: 'expense', scope: 'ibadah', orderIndex: 10 }
];

/**
 * Seed default Indonesian wallets and finance categories (always starting at Rp 0).
 */
export async function ensureFinanceSeed(): Promise<void> {
  const now = Date.now();
  await db.transaction('rw', db.wallets, db.categories, async () => {
    const walletCount = await db.wallets.count();
    if (walletCount === 0) {
      const wallets: Wallet[] = DEFAULT_WALLETS.map((w) => ({
        ...w,
        id: createId(),
        initialBalance: 0,
        manualAdjustment: 0,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      }));
      await db.wallets.bulkAdd(wallets);
    }

    const catCount = await db.categories.count();
    if (catCount === 0) {
      const categories: FinanceCategory[] = DEFAULT_CATEGORIES.map((c) => ({
        ...c,
        id: createId(),
        budgetLimit: null,
        isArchived: false,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      }));
      await db.categories.bulkAdd(categories);
    }
  });
}

/**
 * Ensure user preferences, starter routines, and default finance categories/wallets exist.
 * Never fabricates user transactions or monetary amounts.
 */
export async function ensureInitialData(): Promise<UserPreferences> {
  let prefs = await db.preferences.get('profile');
  if (!prefs) {
    const now = Date.now();
    prefs = {
      ...DEFAULT_PREFERENCES,
      seededStarterRoutines: true,
      updatedAt: now
    };

    await db.transaction('rw', db.preferences, db.dailyRoutines, async () => {
      await db.preferences.put(prefs!);
      const routineCount = await db.dailyRoutines.count();
      if (routineCount === 0) {
        const items: DailyRoutine[] = STARTER_ROUTINES.map((item) => ({
          ...item,
          id: createId(),
          isActive: true,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          syncStatus: 'local'
        }));
        await db.dailyRoutines.bulkAdd(items);
      }
    });
  }

  await ensureFinanceSeed();
  await ensureModuleEntitlements();
  return prefs;
}

/**
 * Restore the 6 curated Muslimah starter routines if a user deleted all routines
 * and clicks the starter-pack button in the empty state.
 */
export async function seedStarterRoutines(): Promise<void> {
  const now = Date.now();
  const items: DailyRoutine[] = STARTER_ROUTINES.map((item) => ({
    ...item,
    id: createId(),
    isActive: true,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    syncStatus: 'local'
  }));
  await db.dailyRoutines.bulkAdd(items);
}
