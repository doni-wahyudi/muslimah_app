import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { db } from '@/db/db';
import {
  mergeDzikirLogs,
  mergeEntitlements,
  resolveEntityConflict,
  SYNC_TABLE_MAPPINGS
} from '@/services/syncRegistry';
import { countPendingLocalChanges, runBidirectionalSync } from '@/services/cloudSyncService';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSyncStore } from '@/stores/useSyncStore';
import App from '@/App';

function createMockSupabaseClient(seed: {
  remoteProfile?: Record<string, unknown> | null;
  remoteEntitlements?: Array<Record<string, unknown>>;
  remoteRecords?: Array<Record<string, unknown>>;
}) {
  const upserts: Record<string, unknown[]> = {
    profiles: [],
    user_module_entitlements: [],
    user_sync_records: []
  };

  const client = {
    from: vi.fn((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: seed.remoteProfile ?? null, error: null })
            })
          }),
          upsert: async (payload: unknown) => {
            upserts.profiles.push(payload);
            return { error: null };
          }
        };
      }
      if (table === 'user_module_entitlements') {
        return {
          select: () => ({
            eq: () => ({
              returns: async () => ({ data: seed.remoteEntitlements ?? [], error: null })
            })
          }),
          upsert: async (payload: unknown) => {
            upserts.user_module_entitlements.push(payload);
            return { error: null };
          }
        };
      }
      if (table === 'user_sync_records') {
        const builder = {
          eq: () => builder,
          order: () => builder,
          gte: () => builder,
          returns: async () => ({ data: seed.remoteRecords ?? [], error: null })
        };
        return {
          select: () => builder,
          upsert: async (payload: unknown) => {
            upserts.user_sync_records.push(payload);
            return { error: null };
          }
        };
      }
      throw new Error(`Unexpected table ${table}`);
    })
  };

  return {
    client: client as unknown as SupabaseClient,
    upserts
  };
}

describe('Cloud Synchronization Engine & Conflict Resolution', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await db.preferences.clear();
    await db.tasks.clear();
    await db.dzikirLogs.clear();
    await db.kajianNotes.clear();
    await db.moduleEntitlements.clear();
    useAuthStore.getState().setSession(null);
    useSyncStore.getState().resetSyncSession();
  });

  it('covers all 31 Dexie entity tables in SYNC_TABLE_MAPPINGS', () => {
    expect(SYNC_TABLE_MAPPINGS.length).toBe(31);
  });

  it('resolves LWW conflicts and merges same-day Dzikir logs and Module entitlements safely', () => {
    expect(resolveEntityConflict(undefined, 1000)).toBe('remote');
    expect(resolveEntityConflict({ updatedAt: 500, syncStatus: 'synced' }, 1000)).toBe('remote');
    expect(resolveEntityConflict({ updatedAt: 1500, syncStatus: 'pending' }, 1000)).toBe('local');

    const mergedDzikir = mergeDzikirLogs(
      {
        id: 'd-local',
        dateKey: '2026-12-20',
        tasbihCount: 33,
        completedIds: ['pagi-1'],
        createdAt: 100,
        updatedAt: 200,
        deletedAt: null,
        syncStatus: 'pending'
      },
      {
        id: 'd-remote',
        dateKey: '2026-12-20',
        tasbihCount: 66,
        completedIds: ['pagi-1', 'pagi-2'],
        createdAt: 100,
        updatedAt: 300,
        deletedAt: null,
        syncStatus: 'synced'
      }
    );
    expect(mergedDzikir.tasbihCount).toBe(66);
    expect(mergedDzikir.completedIds).toEqual(['pagi-1', 'pagi-2']);
    expect(mergedDzikir.syncStatus).toBe('synced');

    const mergedEnt = mergeEntitlements(
      {
        id: 'e1',
        moduleId: 'keuangan',
        unlocked: true,
        enabled: true,
        source: 'purchase',
        purchasedAt: 1000,
        orderRef: 'ORD-1',
        orderIndex: 2,
        createdAt: 1000,
        updatedAt: 1000,
        deletedAt: null,
        syncStatus: 'pending'
      },
      {
        id: 'e2',
        moduleId: 'keuangan',
        unlocked: false,
        enabled: true,
        source: 'free_core',
        purchasedAt: null,
        orderRef: null,
        orderIndex: 2,
        createdAt: 1000,
        updatedAt: 1500,
        deletedAt: null,
        syncStatus: 'synced'
      }
    );
    // Purchased unlock ownership is never accidentally lost
    expect(mergedEnt.unlocked).toBe(true);
    expect(mergedEnt.orderRef).toBe('ORD-1');
  });

  it('pushes pending local tasks, pulls newer remote records, and merges same-day dzikirLogs', async () => {
    await db.tasks.add({
      id: 'task-local-1',
      title: 'Siapkan bekal sekolah',
      dateKey: '2026-12-20',
      zone: 'subuh_pagi',
      isPriority: true,
      completed: false,
      notes: null,
      createdAt: 1000,
      updatedAt: 2000,
      deletedAt: null,
      syncStatus: 'local'
    });

    await db.dzikirLogs.add({
      id: 'dzikir-local',
      dateKey: '2026-12-20',
      tasbihCount: 33,
      completedIds: ['pagi-kursi'],
      createdAt: 1000,
      updatedAt: 1500,
      deletedAt: null,
      syncStatus: 'local'
    });

    expect(await countPendingLocalChanges()).toBeGreaterThanOrEqual(2);

    const { client, upserts } = createMockSupabaseClient({
      remoteProfile: null,
      remoteEntitlements: [],
      remoteRecords: [
        {
          entity_type: 'tasks',
          entity_id: 'task-remote-1',
          payload: {
            id: 'task-remote-1',
            title: 'Murajaah Juz 30 dari HP lain',
            dateKey: '2026-12-20',
            zone: 'maghrib_malam',
            isPriority: true,
            completed: false,
            notes: null,
            createdAt: 1000,
            updatedAt: 3000,
            deletedAt: null,
            syncStatus: 'synced'
          },
          client_updated_at: 3000,
          deleted_at: null,
          updated_at: '2026-12-20T10:00:00.000Z'
        },
        {
          entity_type: 'dzikir_logs',
          entity_id: 'dzikir-remote-other-id',
          payload: {
            id: 'dzikir-remote-other-id',
            dateKey: '2026-12-20',
            tasbihCount: 99,
            completedIds: ['pagi-ikhlas'],
            createdAt: 1000,
            updatedAt: 2500,
            deletedAt: null,
            syncStatus: 'synced'
          },
          client_updated_at: 2500,
          deleted_at: null,
          updated_at: '2026-12-20T10:01:00.000Z'
        }
      ]
    });

    const summary = await runBidirectionalSync({
      client,
      userId: 'user-123'
    });

    expect(summary.pulled).toBe(2);
    expect(summary.pushed).toBeGreaterThanOrEqual(1);
    expect(upserts.profiles.length).toBe(1);
    expect(upserts.user_sync_records.length).toBeGreaterThanOrEqual(1);

    const remoteTask = await db.tasks.get('task-remote-1');
    expect(remoteTask?.title).toBe('Murajaah Juz 30 dari HP lain');
    expect(remoteTask?.syncStatus).toBe('synced');

    const localTask = await db.tasks.get('task-local-1');
    expect(localTask?.syncStatus).toBe('synced');

    const todayDzikir = await db.dzikirLogs.where('dateKey').equals('2026-12-20').first();
    expect(todayDzikir?.tasbihCount).toBe(99);
    expect(todayDzikir?.completedIds).toContain('pagi-kursi');
    expect(todayDzikir?.completedIds).toContain('pagi-ikhlas');
  });

  it('displays live Cloud Sync controls and auto-sync toggle in /ruang when signed in', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/ruang');

    render(<App />);
    expect(
      await screen.findByRole('heading', { name: /Akun & Sinkronisasi Cloud/i })
    ).toBeInTheDocument();

    act(() => {
      useAuthStore.getState().setSession({
        access_token: 'tok',
        refresh_token: 'ref',
        expires_in: 3600,
        token_type: 'bearer',
        user: { id: 'u-1', email: 'aisyah@example.com' } as User
      });
    });

    expect(await screen.findByText('aisyah@example.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sinkronkan Sekarang/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cadangkan Penuh/i })).toBeInTheDocument();

    const autoSwitch = screen.getByRole('switch', {
      name: /Aktifkan atau matikan sinkronisasi otomatis/i
    });
    expect(autoSwitch).toHaveAttribute('aria-checked', 'true');
    await user.click(autoSwitch);
    expect(autoSwitch).toHaveAttribute('aria-checked', 'false');
  });
});
