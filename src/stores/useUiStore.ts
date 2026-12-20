import { create } from 'zustand';
import type { ArabicFontScale, ThemeMode, TransactionType } from '@/db/types';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'neutral' | 'success' | 'danger';
}

export type QuickAddTab = 'transaksi' | 'tugas' | 'rutinitas';

export interface QuickAddTxPrefill {
  note?: string;
  categoryNameHint?: string;
}

interface FocusTimerState {
  mode: 'focus' | 'break';
  focusMinutes: number;
  breakMinutes: number;
  remainingSec: number;
  running: boolean;
  label: string;
}

interface UiState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;

  hideBalances: boolean;
  setHideBalances: (hidden: boolean) => void;

  arabicFontScale: ArabicFontScale;
  setArabicFontScale: (scale: ArabicFontScale) => void;

  quickAddOpen: boolean;
  quickAddTab: QuickAddTab;
  quickAddTxPresetType: TransactionType;
  quickAddTxPrefill: QuickAddTxPrefill | null;
  openQuickAdd: (
    tab?: QuickAddTab,
    txType?: TransactionType,
    prefill?: QuickAddTxPrefill
  ) => void;
  closeQuickAdd: () => void;

  brandKitOpen: boolean;
  openBrandKit: () => void;
  closeBrandKit: () => void;

  moduleSwitcherOpen: boolean;
  openModuleSwitcher: () => void;
  closeModuleSwitcher: () => void;

  sideDrawerOpen: boolean;
  openSideDrawer: () => void;
  closeSideDrawer: () => void;
  toggleSideDrawer: () => void;

  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  focusTimer: FocusTimerState;
  startFocus: () => void;
  pauseFocus: () => void;
  resetFocus: () => void;
  setFocusPreset: (focusMinutes: number, breakMinutes: number) => void;
  switchFocusMode: () => void;
  setFocusLabel: (label: string) => void;
  tickFocus: () => {
    completedMode: 'focus' | 'break' | null;
    durationMinutes: number;
    label: string;
  };
}

export const useUiStore = create<UiState>((set, get) => ({
  theme: 'light',
  setTheme: (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('safa-theme', theme);
    } catch {
      // ignore storage restrictions
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#181512' : '#F7F3EC');
    }
    set({ theme });
  },

  hideBalances: false,
  setHideBalances: (hideBalances) => set({ hideBalances }),

  arabicFontScale: 'md',
  setArabicFontScale: (arabicFontScale) => set({ arabicFontScale }),

  quickAddOpen: false,
  quickAddTab: 'transaksi',
  quickAddTxPresetType: 'expense',
  quickAddTxPrefill: null,
  openQuickAdd: (tab = 'transaksi', txType = 'expense', prefill) =>
    set({
      quickAddOpen: true,
      quickAddTab: tab,
      quickAddTxPresetType: txType,
      quickAddTxPrefill: prefill ?? null
    }),
  closeQuickAdd: () => set({ quickAddOpen: false, quickAddTxPrefill: null }),

  brandKitOpen: false,
  openBrandKit: () => set({ brandKitOpen: true }),
  closeBrandKit: () => set({ brandKitOpen: false }),

  moduleSwitcherOpen: false,
  openModuleSwitcher: () => set({ moduleSwitcherOpen: true }),
  closeModuleSwitcher: () => set({ moduleSwitcherOpen: false }),

  sideDrawerOpen: false,
  openSideDrawer: () => set({ sideDrawerOpen: true }),
  closeSideDrawer: () => set({ sideDrawerOpen: false }),
  toggleSideDrawer: () => set((s) => ({ sideDrawerOpen: !s.sideDrawerOpen })),

  toasts: [],
  pushToast: (text, tone = 'neutral') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts.slice(-2), { id, text, tone }] }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 3200);
  },
  dismissToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) })),

  focusTimer: {
    mode: 'focus',
    focusMinutes: 25,
    breakMinutes: 5,
    remainingSec: 25 * 60,
    running: false,
    label: 'Sesi fokus harian'
  },
  startFocus: () =>
    set((state) => ({ focusTimer: { ...state.focusTimer, running: true } })),
  pauseFocus: () =>
    set((state) => ({ focusTimer: { ...state.focusTimer, running: false } })),
  resetFocus: () =>
    set((state) => {
      const mins =
        state.focusTimer.mode === 'focus'
          ? state.focusTimer.focusMinutes
          : state.focusTimer.breakMinutes;
      return {
        focusTimer: { ...state.focusTimer, running: false, remainingSec: mins * 60 }
      };
    }),
  setFocusPreset: (focusMinutes, breakMinutes) =>
    set((state) => ({
      focusTimer: {
        ...state.focusTimer,
        focusMinutes,
        breakMinutes,
        running: false,
        remainingSec: (state.focusTimer.mode === 'focus' ? focusMinutes : breakMinutes) * 60
      }
    })),
  switchFocusMode: () =>
    set((state) => {
      const nextMode = state.focusTimer.mode === 'focus' ? 'break' : 'focus';
      const mins =
        nextMode === 'focus' ? state.focusTimer.focusMinutes : state.focusTimer.breakMinutes;
      return {
        focusTimer: {
          ...state.focusTimer,
          mode: nextMode,
          running: false,
          remainingSec: mins * 60
        }
      };
    }),
  setFocusLabel: (label) =>
    set((state) => ({ focusTimer: { ...state.focusTimer, label } })),
  tickFocus: () => {
    const current = get().focusTimer;
    if (!current.running) {
      return { completedMode: null, durationMinutes: 0, label: current.label };
    }
    if (current.remainingSec > 1) {
      set({
        focusTimer: { ...current, remainingSec: current.remainingSec - 1 }
      });
      return { completedMode: null, durationMinutes: 0, label: current.label };
    }
    const completedMode = current.mode;
    const durationMinutes =
      completedMode === 'focus' ? current.focusMinutes : current.breakMinutes;
    const nextMode = completedMode === 'focus' ? 'break' : 'focus';
    const nextMins = nextMode === 'focus' ? current.focusMinutes : current.breakMinutes;
    set({
      focusTimer: {
        ...current,
        running: false,
        mode: nextMode,
        remainingSec: nextMins * 60
      }
    });
    return { completedMode, durationMinutes, label: current.label };
  }
}));
