import { create } from 'zustand';

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

interface PinState {
  pinEnabled: boolean;
  locked: boolean;
  failedAttempts: number;
  lockoutUntil: number | null;

  setPinEnabled: (enabled: boolean) => void;
  setLocked: (locked: boolean) => void;
  registerFailedAttempt: () => { lockedOut: boolean; remainingAttempts: number };
  clearFailedAttempts: () => void;
}

export const usePinStore = create<PinState>((set, get) => ({
  pinEnabled: false,
  locked: false,
  failedAttempts: 0,
  lockoutUntil: null,

  setPinEnabled: (pinEnabled) => set({ pinEnabled }),
  setLocked: (locked) =>
    set((state) => ({
      locked,
      failedAttempts: locked ? state.failedAttempts : 0,
      lockoutUntil: locked ? state.lockoutUntil : null
    })),
  registerFailedAttempt: () => {
    const next = get().failedAttempts + 1;
    if (next >= MAX_ATTEMPTS) {
      set({
        failedAttempts: next,
        lockoutUntil: Date.now() + LOCKOUT_MS
      });
      return { lockedOut: true, remainingAttempts: 0 };
    }
    set({ failedAttempts: next });
    return { lockedOut: false, remainingAttempts: MAX_ATTEMPTS - next };
  },
  clearFailedAttempts: () => set({ failedAttempts: 0, lockoutUntil: null })
}));
