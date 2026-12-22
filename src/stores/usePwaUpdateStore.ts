import { create } from 'zustand';

export type SwStatus = 'idle' | 'registering' | 'active' | 'unsupported' | 'error';

interface PwaUpdateState {
  needRefresh: boolean;
  dismissed: boolean;
  updating: boolean;
  checking: boolean;
  offlineReady: boolean;
  swStatus: SwStatus;
  swError: string | null;

  setNeedRefresh: (value: boolean) => void;
  setDismissed: (value: boolean) => void;
  setUpdating: (value: boolean) => void;
  setChecking: (value: boolean) => void;
  setOfflineReady: (value: boolean) => void;
  setSwStatus: (status: SwStatus, error?: string | null) => void;
}

export const usePwaUpdateStore = create<PwaUpdateState>((set) => ({
  needRefresh: false,
  dismissed: false,
  updating: false,
  checking: false,
  offlineReady: false,
  swStatus: 'idle',
  swError: null,

  setNeedRefresh: (needRefresh) =>
    set((state) => ({
      needRefresh,
      dismissed: needRefresh ? false : state.dismissed
    })),
  setDismissed: (dismissed) => set({ dismissed }),
  setUpdating: (updating) => set({ updating }),
  setChecking: (checking) => set({ checking }),
  setOfflineReady: (offlineReady) => set({ offlineReady }),
  setSwStatus: (swStatus, swError = null) => set({ swStatus, swError })
}));
