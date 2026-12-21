export type SyncStatus = 'local' | 'pending' | 'synced';

export interface BaseEntity {
  id: string;
  createdAt: number;
  updatedAt: number;
  deletedAt: number | null;
  syncStatus: SyncStatus;
}

export type ThemeMode = 'light' | 'dark';
export type ArabicFontScale = 'sm' | 'md' | 'lg';

export type RoutineZone =
  | 'subuh_pagi'
  | 'dzuhur_siang'
  | 'ashar_petang'
  | 'maghrib_malam';

export const ROUTINE_ZONES: Array<{ id: RoutineZone; label: string }> = [
  { id: 'subuh_pagi', label: 'Subuh & Pagi' },
  { id: 'dzuhur_siang', label: 'Dzuhur & Siang' },
  { id: 'ashar_petang', label: 'Ashar & Petang' },
  { id: 'maghrib_malam', label: 'Maghrib & Malam' }
];

export type ModuleId =
  | 'rencana'
  | 'ibadah'
  | 'keuangan'
  | 'dapur'
  | 'usaha'
  | 'tantangan'
  | 'jurnal'
  | 'kajian_eo'
  | 'lingkar'
  | 'parenting'
  | 'umrah_haji';

export type EntitlementSource = 'free_core' | 'dev_unlock' | 'purchase' | 'bundle' | 'voucher';

export interface ModuleEntitlement extends BaseEntity {
  moduleId: ModuleId;
  unlocked: boolean;
  enabled: boolean;
  source: EntitlementSource;
  purchasedAt: number | null;
  orderRef: string | null;
  orderIndex: number;
}

export interface UserPreferences {
  key: 'profile';
  displayName: string;
  cityId: string;
  cityName: string;
  lat: number;
  lng: number;
  salaryDay: number;
  theme: ThemeMode;
  seededStarterRoutines: boolean;
  pinnedModuleIds?: ModuleId[];
  devUnlockAll?: boolean;
  lowEnergyMode?: boolean;
  hideBalances?: boolean;
  arabicFontScale?: ArabicFontScale;
  pinEnabled?: boolean;
  pinHash?: string | null;
  pinUpdatedAt?: number | null;
  updatedAt: number;
}

/* =========================================================
   PHASE 1: RENCANA & IBADAH ENTITIES
   ========================================================= */

export interface DailyRoutine extends BaseEntity {
  title: string;
  altTitle: string | null;
  zone: RoutineZone;
  isPrayerOrFast: boolean;
  targetCount: number | null;
  targetUnit: string | null;
  orderIndex: number;
  isActive: boolean;
}

export interface RoutineLog extends BaseEntity {
  routineId: string;
  dateKey: string; // YYYY-MM-DD
  completed: boolean;
  countValue: number;
  usedHaidAlt: boolean;
}

export interface PlanTask extends BaseEntity {
  title: string;
  dateKey: string; // YYYY-MM-DD
  zone: RoutineZone;
  isPriority: boolean;
  completed: boolean;
  notes: string | null;
}

export interface HaidCycle extends BaseEntity {
  startDate: string; // YYYY-MM-DD
  endDate: string | null; // null while active
  isRamadan: boolean;
  qadhaDaysRecorded: number;
  notes: string | null;
}

export interface FocusSession extends BaseEntity {
  dateKey: string; // YYYY-MM-DD
  durationMinutes: number;
  mode: 'focus' | 'break';
  label: string;
}

/* =========================================================
   PHASE 2: KEUANGAN SYARIAH & RUMAH TANGGA ENTITIES
   ========================================================= */

export type WalletType = 'cash' | 'bank' | 'ewallet' | 'other';
export type FinanceScope = 'rumah_tangga' | 'pribadi' | 'ibadah';
export type TransactionType = 'income' | 'expense' | 'sedekah';
export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type SavingsPurpose = 'darurat' | 'qurban' | 'umrah' | 'pendidikan' | 'lainnya';
export type DebtType = 'receivable' | 'payable'; // receivable = piutang, payable = utang

export interface Wallet extends BaseEntity {
  name: string;
  type: WalletType;
  initialBalance: number;
  manualAdjustment: number;
  note: string | null;
  isDefault: boolean;
  orderIndex: number;
}

export interface FinanceCategory extends BaseEntity {
  name: string;
  type: 'income' | 'expense';
  scope: FinanceScope;
  budgetLimit: number | null;
  orderIndex: number;
  isArchived: boolean;
}

export interface Transaction extends BaseEntity {
  type: TransactionType;
  amount: number;
  categoryId: string;
  walletId: string;
  dateKey: string; // YYYY-MM-DD
  note: string;
  tags: string[];
  splitGroupId: string | null;
  recurringRuleId: string | null;
  debtId: string | null;
}

export interface WalletTransfer extends BaseEntity {
  fromWalletId: string;
  toWalletId: string;
  amount: number;
  dateKey: string;
  note: string | null;
}

export interface RecurringRule extends BaseEntity {
  title: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  walletId: string;
  frequency: RecurringFrequency;
  startDate: string; // YYYY-MM-DD
  lastGeneratedDate: string | null;
  isActive: boolean;
}

export interface BillReminder extends BaseEntity {
  name: string;
  amount: number;
  dueDay: number; // 1..31
  categoryId: string;
  walletId: string;
  lastPaidCycleKey: string | null; // e.g. YYYY-MM
  isActive: boolean;
}

export interface SavingsGoal extends BaseEntity {
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string | null;
  purpose: SavingsPurpose;
}

export interface DebtPayment {
  id: string;
  amount: number;
  dateKey: string;
  walletId: string | null;
  transactionId: string | null;
  note: string | null;
  createdAt: number;
}

export interface DebtRecord extends BaseEntity {
  type: DebtType;
  personName: string;
  totalAmount: number;
  dueDate: string | null;
  note: string | null;
  walletId: string | null;
  isPaid: boolean;
  payments: DebtPayment[];
}

export interface ZakatRecord extends BaseEntity {
  kind: 'maal' | 'fitrah';
  dateKey: string;
  amount: number;
  basisDetail: string;
  transactionId: string | null;
}

export interface QuickTemplate extends BaseEntity {
  name: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  walletId: string;
  note: string;
  usageCount: number;
}

/* =========================================================
   PHASE 3: RUMAH TANGGA, TANTANGAN, QADHA, WELLNESS & BACAAN
   ========================================================= */

export type StorageLocation =
  | 'Kulkas Atas'
  | 'Kulkas Bawah'
  | 'Freezer'
  | 'Lemari Dapur'
  | 'Meja Dapur';

export const STORAGE_LOCATIONS: StorageLocation[] = [
  'Kulkas Atas',
  'Kulkas Bawah',
  'Freezer',
  'Lemari Dapur',
  'Meja Dapur'
];

export type PantryCategory =
  | 'Sayuran'
  | 'Buah'
  | 'Daging/Protein'
  | 'Bumbu & Rempah'
  | 'Minuman'
  | 'Susu & Olahan'
  | 'Karbohidrat'
  | 'Makanan Beku'
  | 'Saus & Kondimen'
  | 'Lainnya';

export const PANTRY_CATEGORIES: PantryCategory[] = [
  'Sayuran',
  'Buah',
  'Daging/Protein',
  'Bumbu & Rempah',
  'Minuman',
  'Susu & Olahan',
  'Karbohidrat',
  'Makanan Beku',
  'Saus & Kondimen',
  'Lainnya'
];

export type QuantityFraction = 'full' | 'three_quarters' | 'half' | 'quarter' | 'empty';

export const QUANTITY_FRACTIONS: Array<{ id: QuantityFraction; label: string }> = [
  { id: 'full', label: 'Penuh' },
  { id: 'three_quarters', label: '3/4' },
  { id: 'half', label: '1/2' },
  { id: 'quarter', label: '1/4' },
  { id: 'empty', label: 'Habis' }
];

export interface PantryItem extends BaseEntity {
  name: string;
  category: PantryCategory;
  storageLocation: StorageLocation;
  quantityLabel: string;
  fraction: QuantityFraction;
  purchaseDate: string; // YYYY-MM-DD
  expiredDate: string | null; // YYYY-MM-DD
  notes: string | null;
}

export interface ChallengeHabitItem {
  id: string;
  title: string;
}

export interface Challenge extends BaseEntity {
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  habitItems: ChallengeHabitItem[];
  notes: string | null;
  isArchived: boolean;
}

export interface ChallengeLog extends BaseEntity {
  challengeId: string;
  habitItemId: string;
  dateKey: string; // YYYY-MM-DD
  completed: boolean;
}

export interface QadhaFastEntry extends BaseEntity {
  yearHijri: string; // e.g. "1447 H"
  totalDaysOwed: number;
  completedDates: string[]; // YYYY-MM-DD
  sourceCycleId: string | null;
  notes: string | null;
}

export type MoodLevel = 'tenang' | 'syukur' | 'biasa' | 'lelah' | 'perlu_jeda';

export interface WellnessLog extends BaseEntity {
  dateKey: string; // YYYY-MM-DD
  waterGlasses: number;
  waterGoal: number;
  sleepHours: number | null;
  mood: MoodLevel | null;
  gratitudeNote: string | null;
  fatigueNote?: string | null;
  tomorrowPrayer?: string | null;
}

export type ReadingCategory =
  | "Al-Qur'an & Tafsir"
  | 'Fiqih & Ibadah'
  | 'Keluarga & Parenting'
  | 'Keuangan'
  | 'Umum';

export type ReadingStatus = 'want' | 'reading' | 'finished';

export interface ReadingItem extends BaseEntity {
  title: string;
  author: string | null;
  category: ReadingCategory;
  totalPages: number | null;
  currentPage: number;
  status: ReadingStatus;
  notes: string | null;
}

export type AnnualGoalArea = 'ibadah' | 'keluarga' | 'keuangan' | 'ilmu' | 'kesehatan';

export interface AnnualGoal extends BaseEntity {
  year: number;
  area: AnnualGoalArea;
  title: string;
  progressPercent: number; // 0..100
  isCompleted: boolean;
  notes: string | null;
}

/* =========================================================
   POLISH EXPANSION: DZIKIR/QURAN, MEAL PLAN, USAHA/ARISAN, KAJIAN
   ========================================================= */

export interface DzikirDailyLog extends BaseEntity {
  dateKey: string; // YYYY-MM-DD
  tasbihCount: number;
  completedIds: string[]; // e.g. ['pagi-1', 'petang-2']
}

export interface KhatamPlan extends BaseEntity {
  title: string;
  targetDays: number;
  totalPages: number; // standard Mushaf Madinah = 604
  pagesRead: number;
  startDate: string; // YYYY-MM-DD
  isActive: boolean;
}

export interface HafalanItem extends BaseEntity {
  surahName: string;
  ayahRange: string; // e.g. "1-30"
  status: 'menghafal' | 'lancar' | 'perlu_ulang';
  lastReviewedDate: string; // YYYY-MM-DD
  reviewCount: number;
}

export type MealSlot = 'pagi' | 'siang' | 'malam' | 'bekal';

export interface MealPlanEntry extends BaseEntity {
  dateKey: string; // YYYY-MM-DD
  slot: MealSlot;
  dishName: string;
  ingredients: string[];
  notes: string | null;
}

export interface ShoppingItem extends BaseEntity {
  name: string;
  quantityLabel: string;
  estimatedPrice: number;
  checked: boolean;
  source: 'manual' | 'meal_plan' | 'pantry';
}

export type BusinessEntryType = 'sale' | 'cost';

export interface BusinessEntry extends BaseEntity {
  type: BusinessEntryType;
  dateKey: string; // YYYY-MM-DD
  amount: number;
  title: string;
  note: string | null;
}

export type BusinessOrderStatus = 'belum_bayar' | 'dp' | 'lunas';

export interface BusinessOrder extends BaseEntity {
  customerName: string;
  itemSummary: string;
  totalAmount: number;
  paidAmount: number;
  dueDate: string | null;
  status: BusinessOrderStatus;
}

export interface ArisanMember {
  id: string;
  name: string;
  paidCurrentRound: boolean;
  hasWon: boolean;
}

export interface ArisanGroup extends BaseEntity {
  name: string;
  kind: 'arisan' | 'patungan';
  contributionAmount: number;
  currentRound: number;
  currentWinnerName: string | null;
  members: ArisanMember[];
  notes: string | null;
}

export interface KajianActionPoint {
  id: string;
  text: string;
  convertedTo: 'task' | 'routine' | null;
}

export interface KajianNote extends BaseEntity {
  title: string;
  speaker: string;
  dateKey: string; // YYYY-MM-DD
  topic: string;
  summary: string;
  actionPoints: KajianActionPoint[];
}
