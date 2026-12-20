import { create } from 'zustand';

export type CloudSyncState = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface SyncRunSummary {
  pushed: number;
  pulled: number;
  profileSynced: boolean;
  entitlementsSynced: number;
}

const AUTO_SYNC_KEY = 'safa-cloud-auto-sync-v1';

function readInitialAutoSync(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(AUTO_SYNC_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

interface SyncStoreState {
  status: CloudSyncState;
  lastSyncedAt: number | null;
  pendingCount: number;
  lastSummary: SyncRunSummary | null;
  lastError: string | null;
  autoSyncEnabled: boolean;

  setStatus: (status: CloudSyncState) => void;
  setLastSyncedAt: (ts: number | null) => void;
  setPendingCount: (count: number) => void;
  setLastSummary: (summary: SyncRunSummary | null) => void;
  setLastError: (err: string | null) => void;
  setAutoSyncEnabled: (enabled: boolean) => void;
  resetSyncSession: () => void;
}

export const useSyncStore = create<SyncStoreState>((set) => ({
  status: 'idle',
  lastSyncedAt: null,
  pendingCount: 0,
  lastSummary: null,
  lastError: null,
  autoSyncEnabled: readInitialAutoSync(),

  setStatus: (status) => set({ status }),
  setLastSyncedAt: (lastSyncedAt) => set({ lastSyncedAt }),
  setPendingCount: (pendingCount) => set({ pendingCount }),
  setLastSummary: (lastSummary) => set({ lastSummary }),
  setLastError: (lastError) => set({ lastError }),
  setAutoSyncEnabled: (autoSyncEnabled) => {
    try {
      window.localStorage.setItem(AUTO_SYNC_KEY, autoSyncEnabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    set({ autoSyncEnabled });
  },
  resetSyncSession: () =>
    set({
      status: 'idle',
      lastSyncedAt: null,
      lastSummary: null,
      lastError: null
    })
}));
