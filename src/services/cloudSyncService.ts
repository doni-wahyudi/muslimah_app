import type { SupabaseClient } from '@supabase/supabase-js';
import { db } from '@/db/db';
import { DEFAULT_PREFERENCES } from '@/db/seed';
import type {
  ArabicFontScale,
  BaseEntity,
  DzikirDailyLog,
  ModuleEntitlement,
  ModuleId,
  ThemeMode,
  UserPreferences
} from '@/db/types';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSyncStore, type SyncRunSummary } from '@/stores/useSyncStore';
import { useUiStore } from '@/stores/useUiStore';
import { usePinStore } from '@/stores/usePinStore';
import { createId } from '@/utils/id';
import {
  mergeDzikirLogs,
  mergeEntitlements,
  resolveEntityConflict,
  SYNC_TABLE_BY_TYPE,
  SYNC_TABLE_MAPPINGS,
  type SyncEntityType
} from './syncRegistry';

interface RemoteProfileRow {
  id: string;
  display_name: string;
  city_id: string;
  city_name: string;
  lat: number;
  lng: number;
  salary_day: number;
  theme: string;
  low_energy_mode: boolean;
  hide_balances: boolean;
  arabic_font_scale: string;
  dev_unlock_all: boolean;
  pinned_module_ids: string[] | null;
  pin_enabled?: boolean | null;
  pin_hash?: string | null;
  pin_updated_at?: number | null;
  updated_at: string;
}

interface RemoteEntitlementRow {
  id: string;
  user_id: string;
  module_id: string;
  unlocked: boolean;
  enabled: boolean;
  source: string;
  purchased_at: string | null;
  order_ref: string | null;
  order_index: number;
  created_at: string;
  updated_at: string;
}

interface RemoteSyncRecordRow {
  entity_type: SyncEntityType;
  entity_id: string;
  payload: Record<string, unknown>;
  client_updated_at: number;
  deleted_at: string | null;
  updated_at: string;
}

export interface SyncNowResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
  summary?: SyncRunSummary;
}

const BATCH_SIZE = 100;
let activeSyncPromise: Promise<SyncNowResult> | null = null;

function lastSyncKey(userId: string) {
  return `safa-cloud-last-sync-${userId}`;
}

function serverCursorKey(userId: string) {
  return `safa-cloud-cursor-${userId}`;
}

export function getSavedLastSyncedAt(userId: string): number | null {
  try {
    const raw = window.localStorage.getItem(lastSyncKey(userId));
    if (!raw) return null;
    const n = Number.parseInt(raw, 10);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function saveLastSyncedMeta(userId: string, syncedAt: number, serverCursor: string | null) {
  try {
    window.localStorage.setItem(lastSyncKey(userId), String(syncedAt));
    if (serverCursor) {
      window.localStorage.setItem(serverCursorKey(userId), serverCursor);
    }
  } catch {
    // ignore storage quota errors
  }
}

function getServerCursor(userId: string): string | null {
  try {
    return window.localStorage.getItem(serverCursorKey(userId));
  } catch {
    return null;
  }
}

export async function countPendingLocalChanges(): Promise<number> {
  let count = 0;
  for (const mapping of SYNC_TABLE_MAPPINGS) {
    const rows = await mapping.getTable().toArray();
    for (const row of rows) {
      if (row.syncStatus !== 'synced') count += 1;
    }
  }
  const entitlements = await db.moduleEntitlements.toArray();
  for (const e of entitlements) {
    if (e.syncStatus !== 'synced') count += 1;
  }
  return count;
}

async function syncPreferencesWithCloud(
  client: SupabaseClient,
  userId: string
): Promise<boolean> {
  const localPrefs = (await db.preferences.get('profile')) ?? DEFAULT_PREFERENCES;

  const { data: remote, error: fetchErr } = await client
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle<RemoteProfileRow>();

  if (fetchErr) throw new Error(fetchErr.message);

  const remoteUpdatedAt = remote ? Date.parse(remote.updated_at) || 0 : 0;
  const remotePinUpdatedAt = Number(remote?.pin_updated_at ?? 0) || 0;
  const localPinUpdatedAt = Number(localPrefs.pinUpdatedAt ?? 0) || 0;

  // Resolve PIN independently using pinUpdatedAt so theme/city edits never overwrite a newer PIN
  const useRemotePin = Boolean(remote && remotePinUpdatedAt > localPinUpdatedAt);
  const resolvedPinEnabled = useRemotePin
    ? Boolean(remote?.pin_enabled && remote?.pin_hash)
    : Boolean(localPrefs.pinEnabled && localPrefs.pinHash);
  const resolvedPinHash = useRemotePin
    ? (remote?.pin_hash ?? null)
    : (localPrefs.pinHash ?? null);
  const resolvedPinUpdatedAt = useRemotePin
    ? remotePinUpdatedAt
    : (localPrefs.pinUpdatedAt ?? null);

  if (remote && (remoteUpdatedAt > localPrefs.updatedAt || useRemotePin)) {
    const preferRemoteGeneral = remoteUpdatedAt > localPrefs.updatedAt;
    const nextTheme: ThemeMode = preferRemoteGeneral
      ? remote.theme === 'dark'
        ? 'dark'
        : 'light'
      : localPrefs.theme;
    const nextArabic: ArabicFontScale = preferRemoteGeneral
      ? remote.arabic_font_scale === 'sm' || remote.arabic_font_scale === 'lg'
        ? remote.arabic_font_scale
        : 'md'
      : (localPrefs.arabicFontScale ?? 'md');

    const merged: UserPreferences = {
      ...localPrefs,
      displayName: preferRemoteGeneral ? remote.display_name || localPrefs.displayName : localPrefs.displayName,
      cityId: preferRemoteGeneral ? remote.city_id || localPrefs.cityId : localPrefs.cityId,
      cityName: preferRemoteGeneral ? remote.city_name || localPrefs.cityName : localPrefs.cityName,
      lat: preferRemoteGeneral && Number.isFinite(remote.lat) ? remote.lat : localPrefs.lat,
      lng: preferRemoteGeneral && Number.isFinite(remote.lng) ? remote.lng : localPrefs.lng,
      salaryDay: preferRemoteGeneral ? remote.salary_day || localPrefs.salaryDay : localPrefs.salaryDay,
      theme: nextTheme,
      lowEnergyMode: preferRemoteGeneral ? Boolean(remote.low_energy_mode) : localPrefs.lowEnergyMode,
      hideBalances: preferRemoteGeneral ? Boolean(remote.hide_balances) : localPrefs.hideBalances,
      arabicFontScale: nextArabic,
      devUnlockAll:
        preferRemoteGeneral && typeof remote.dev_unlock_all === 'boolean'
          ? remote.dev_unlock_all
          : localPrefs.devUnlockAll,
      pinnedModuleIds: preferRemoteGeneral
        ? ((remote.pinned_module_ids as ModuleId[] | null) ?? localPrefs.pinnedModuleIds)
        : localPrefs.pinnedModuleIds,
      pinEnabled: resolvedPinEnabled,
      pinHash: resolvedPinHash,
      pinUpdatedAt: resolvedPinUpdatedAt,
      updatedAt: Math.max(remoteUpdatedAt, localPrefs.updatedAt)
    };

    await db.preferences.put(merged);
    const ui = useUiStore.getState();
    ui.setTheme(nextTheme);
    ui.setHideBalances(merged.hideBalances ?? false);
    ui.setArabicFontScale(nextArabic);
    usePinStore.getState().setPinEnabled(resolvedPinEnabled);

    // If general local prefs are still newer than remote, push the merged result up too
    if (preferRemoteGeneral && useRemotePin) {
      return true;
    }
  }

  // Push local (or merged) preferences including salted PIN hash to cloud
  const latestLocal = (await db.preferences.get('profile')) ?? localPrefs;
  const { error: upsertErr } = await client.from('profiles').upsert(
    {
      id: userId,
      display_name: latestLocal.displayName,
      city_id: latestLocal.cityId,
      city_name: latestLocal.cityName,
      lat: latestLocal.lat,
      lng: latestLocal.lng,
      salary_day: latestLocal.salaryDay,
      theme: latestLocal.theme,
      low_energy_mode: Boolean(latestLocal.lowEnergyMode),
      hide_balances: Boolean(latestLocal.hideBalances),
      arabic_font_scale: latestLocal.arabicFontScale ?? 'md',
      dev_unlock_all: latestLocal.devUnlockAll ?? true,
      pinned_module_ids: latestLocal.pinnedModuleIds ?? ['rencana', 'keuangan'],
      pin_enabled: Boolean(latestLocal.pinEnabled && latestLocal.pinHash),
      pin_hash: latestLocal.pinEnabled ? (latestLocal.pinHash ?? null) : null,
      pin_updated_at: latestLocal.pinUpdatedAt ?? null
    },
    { onConflict: 'id' }
  );

  if (upsertErr) throw new Error(upsertErr.message);
  return true;
}

async function syncEntitlementsWithCloud(
  client: SupabaseClient,
  userId: string
): Promise<number> {
  const { data: remoteRows, error: fetchErr } = await client
    .from('user_module_entitlements')
    .select('*')
    .eq('user_id', userId)
    .returns<RemoteEntitlementRow[]>();

  if (fetchErr) throw new Error(fetchErr.message);

  const localRows = await db.moduleEntitlements.toArray();
  const localByModule = new Map(localRows.map((r) => [r.moduleId, r]));
  const remoteByModule = new Map((remoteRows ?? []).map((r) => [r.module_id, r]));

  let syncedCount = 0;

  // Apply remote rows into local Dexie
  for (const r of remoteRows ?? []) {
    const modId = r.module_id as ModuleId;
    const remoteEnt: ModuleEntitlement = {
      id: r.id,
      moduleId: modId,
      unlocked: Boolean(r.unlocked),
      enabled: Boolean(r.enabled),
      source: r.source as ModuleEntitlement['source'],
      purchasedAt: r.purchased_at ? Date.parse(r.purchased_at) : null,
      orderRef: r.order_ref,
      orderIndex: r.order_index,
      createdAt: Date.parse(r.created_at) || Date.now(),
      updatedAt: Date.parse(r.updated_at) || Date.now(),
      deletedAt: null,
      syncStatus: 'synced'
    };

    const existing = localByModule.get(modId);
    if (!existing) {
      await db.moduleEntitlements.add(remoteEnt);
      localByModule.set(modId, remoteEnt);
      syncedCount += 1;
    } else {
      const merged = mergeEntitlements(existing, remoteEnt);
      await db.moduleEntitlements.put(merged);
      localByModule.set(modId, merged);
      syncedCount += 1;
    }
  }

  // Upsert local entitlements that are newer or missing remotely
  const toPush = Array.from(localByModule.values())
    .filter((loc) => {
      const rem = remoteByModule.get(loc.moduleId);
      if (!rem) return true;
      const remUpdated = Date.parse(rem.updated_at) || 0;
      return loc.syncStatus !== 'synced' || loc.updatedAt > remUpdated || (loc.unlocked && !rem.unlocked);
    })
    .map((loc) => ({
      user_id: userId,
      module_id: loc.moduleId,
      unlocked: loc.unlocked,
      enabled: loc.enabled,
      source: loc.source,
      purchased_at: loc.purchasedAt ? new Date(loc.purchasedAt).toISOString() : null,
      order_ref: loc.orderRef,
      order_index: loc.orderIndex
    }));

  if (toPush.length > 0) {
    const { error: upsertErr } = await client
      .from('user_module_entitlements')
      .upsert(toPush, { onConflict: 'user_id,module_id' });
    if (upsertErr) throw new Error(upsertErr.message);

    for (const loc of localRows) {
      if (loc.syncStatus !== 'synced') {
        await db.moduleEntitlements.update(loc.id, { syncStatus: 'synced' });
      }
    }
    syncedCount += toPush.length;
  }

  return syncedCount;
}

/**
 * Core bidirectional sync implementation (dependency-injectable client for unit testing).
 */
export async function runBidirectionalSync(params: {
  client: SupabaseClient;
  userId: string;
  forceFullPush?: boolean;
}): Promise<SyncRunSummary> {
  const { client, userId, forceFullPush = false } = params;

  // 1. Sync user profile / preferences
  const profileSynced = await syncPreferencesWithCloud(client, userId);

  // 2. Sync module entitlements
  const entitlementsSynced = await syncEntitlementsWithCloud(client, userId);

  // 3. Pull remote records (incremental if cursor exists and not forcing full sync)
  const cursor = forceFullPush ? null : getServerCursor(userId);
  let query = client
    .from('user_sync_records')
    .select('entity_type, entity_id, payload, client_updated_at, deleted_at, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: true });

  if (cursor) {
    query = query.gte('updated_at', cursor);
  }

  const { data: remoteRecords, error: pullErr } = await query.returns<RemoteSyncRecordRow[]>();
  if (pullErr) throw new Error(pullErr.message);

  let pulled = 0;
  let newestServerTimestamp = cursor;

  // Track remote timestamps so we don't needlessly push back records we just pulled
  const remoteMap = new Map<string, number>();

  for (const row of remoteRecords ?? []) {
    if (!newestServerTimestamp || row.updated_at > newestServerTimestamp) {
      newestServerTimestamp = row.updated_at;
    }
    const mapping = SYNC_TABLE_BY_TYPE.get(row.entity_type);
    if (!mapping) continue;

    const remoteUpdatedAt = Number(row.client_updated_at) || Date.parse(row.updated_at) || Date.now();
    remoteMap.set(`${row.entity_type}:${row.entity_id}`, remoteUpdatedAt);

    const table = mapping.getTable();
    const localExisting = await table.get(row.entity_id);
    const candidate: BaseEntity = {
      ...(row.payload as unknown as BaseEntity),
      id: row.entity_id,
      updatedAt: remoteUpdatedAt,
      deletedAt: row.deleted_at ? Date.parse(row.deleted_at) : null,
      syncStatus: 'synced'
    };

    // Special unique-index handling for dzikirLogs (&dateKey)
    if (row.entity_type === 'dzikir_logs') {
      const remoteLog = candidate as unknown as DzikirDailyLog;
      const sameDate = await db.dzikirLogs.where('dateKey').equals(remoteLog.dateKey).first();
      if (sameDate && sameDate.id !== remoteLog.id) {
        const merged = mergeDzikirLogs(sameDate, remoteLog);
        await db.dzikirLogs.put(merged);
        pulled += 1;
        continue;
      }
      if (sameDate) {
        const merged = mergeDzikirLogs(sameDate, remoteLog);
        await db.dzikirLogs.put(merged);
        pulled += 1;
        continue;
      }
    }

    const winner = resolveEntityConflict(localExisting, remoteUpdatedAt);
    if (winner === 'remote') {
      await table.put(candidate);
      pulled += 1;
    }
  }

  // 4. Collect pending local changes (or all local rows on first sync / forceFullPush)
  const isFirstSyncForUser = !cursor || forceFullPush;
  const rowsToPush: Array<{
    entityType: SyncEntityType;
    row: BaseEntity;
    wire: {
      user_id: string;
      entity_type: SyncEntityType;
      entity_id: string;
      payload: Record<string, unknown>;
      client_updated_at: number;
      deleted_at: string | null;
    };
  }> = [];

  for (const mapping of SYNC_TABLE_MAPPINGS) {
    const localRows = await mapping.getTable().toArray();
    for (const item of localRows) {
      const key = `${mapping.entityType}:${item.id}`;
      const remoteTs = remoteMap.get(key);
      const shouldPush =
        isFirstSyncForUser
          ? remoteTs === undefined || item.updatedAt > remoteTs || item.syncStatus !== 'synced'
          : item.syncStatus !== 'synced';

      if (!shouldPush) continue;

      const cleanPayload = { ...item, syncStatus: 'synced' } as unknown as Record<string, unknown>;
      rowsToPush.push({
        entityType: mapping.entityType,
        row: item,
        wire: {
          user_id: userId,
          entity_type: mapping.entityType,
          entity_id: item.id || createId(),
          payload: cleanPayload,
          client_updated_at: item.updatedAt || Date.now(),
          deleted_at: item.deletedAt ? new Date(item.deletedAt).toISOString() : null
        }
      });
    }
  }

  // 5. Push in batches of 100 and mark local rows as synced
  let pushed = 0;
  for (let i = 0; i < rowsToPush.length; i += BATCH_SIZE) {
    const chunk = rowsToPush.slice(i, i + BATCH_SIZE);
    const { error: upsertErr } = await client
      .from('user_sync_records')
      .upsert(
        chunk.map((c) => c.wire),
        { onConflict: 'user_id,entity_type,entity_id' }
      );
    if (upsertErr) throw new Error(upsertErr.message);

    for (const entry of chunk) {
      const table = SYNC_TABLE_BY_TYPE.get(entry.entityType)?.getTable();
      if (table) {
        await table.update(entry.row.id, { syncStatus: 'synced' } as Partial<BaseEntity>);
      }
    }
    pushed += chunk.length;
  }

  const completedAt = Date.now();
  saveLastSyncedMeta(userId, completedAt, newestServerTimestamp ?? new Date(completedAt).toISOString());

  return {
    pushed,
    pulled,
    profileSynced,
    entitlementsSynced
  };
}

/**
 * Public entry point used by UI buttons & auto-sync controller.
 * Safely deduplicates concurrent sync calls and handles offline state gracefully.
 */
export async function syncNow(options?: {
  forceFullPush?: boolean;
  silent?: boolean;
}): Promise<SyncNowResult> {
  if (activeSyncPromise) {
    return activeSyncPromise;
  }

  const auth = useAuthStore.getState();
  const syncStore = useSyncStore.getState();

  if (!isSupabaseConfigured || !supabase || !auth.user) {
    const pending = await countPendingLocalChanges();
    syncStore.setPendingCount(pending);
    return { ok: false, skipped: true };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const pending = await countPendingLocalChanges();
    syncStore.setPendingCount(pending);
    syncStore.setStatus('offline');
    syncStore.setLastError('Perangkat sedang offline. Perubahan lokal akan otomatis disinkronkan saat internet aktif.');
    return { ok: false, skipped: true, error: 'Perangkat sedang offline.' };
  }

  const userId = auth.user.id;
  syncStore.setStatus('syncing');
  syncStore.setLastError(null);

  activeSyncPromise = (async () => {
    try {
      const summary = await runBidirectionalSync({
        client: supabase,
        userId,
        forceFullPush: options?.forceFullPush
      });

      const remainingPending = await countPendingLocalChanges();
      const now = Date.now();

      syncStore.setStatus('synced');
      syncStore.setLastSyncedAt(now);
      syncStore.setLastSummary(summary);
      syncStore.setPendingCount(remainingPending);
      syncStore.setLastError(null);

      if (!options?.silent) {
        const msg =
          summary.pushed === 0 && summary.pulled === 0
            ? 'Semua data sudah mutakhir di cloud.'
            : `Sinkronisasi selesai: ${summary.pushed} catatan diunggah, ${summary.pulled} diperbarui.`;
        useUiStore.getState().pushToast(msg, 'success');
      }

      return { ok: true, summary };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyinkronkan data ke Supabase.';
      const pending = await countPendingLocalChanges();
      syncStore.setStatus('error');
      syncStore.setPendingCount(pending);
      syncStore.setLastError(message);

      if (!options?.silent) {
        useUiStore.getState().pushToast(`Sinkronisasi gagal: ${message}`, 'danger');
      }
      return { ok: false, error: message };
    } finally {
      activeSyncPromise = null;
    }
  })();

  return activeSyncPromise;
}

/**
 * Starts background auto-sync listeners:
 * - Syncs when device comes back online
 * - Syncs when tab becomes visible after >60s idle
 * - Periodic sync every 3 minutes when signed in & autoSyncEnabled
 */
export function startAutoSyncController(): () => void {
  const refreshPending = async () => {
    const pending = await countPendingLocalChanges();
    useSyncStore.getState().setPendingCount(pending);
  };

  void refreshPending();

  const onOnline = () => {
    const { autoSyncEnabled } = useSyncStore.getState();
    if (autoSyncEnabled && useAuthStore.getState().user) {
      void syncNow({ silent: true });
    }
  };

  const onOffline = () => {
    if (useAuthStore.getState().user) {
      useSyncStore.getState().setStatus('offline');
    }
  };

  const onVisibility = () => {
    if (document.visibilityState !== 'visible') return;
    const { autoSyncEnabled, lastSyncedAt } = useSyncStore.getState();
    const user = useAuthStore.getState().user;
    if (!autoSyncEnabled || !user) return;
    const elapsed = lastSyncedAt ? Date.now() - lastSyncedAt : Infinity;
    if (elapsed >= 60_000) {
      void syncNow({ silent: true });
    }
  };

  window.addEventListener('online', onOnline);
  window.addEventListener('offline', onOffline);
  document.addEventListener('visibilitychange', onVisibility);

  const intervalId = window.setInterval(() => {
    const { autoSyncEnabled } = useSyncStore.getState();
    const user = useAuthStore.getState().user;
    if (user && autoSyncEnabled && navigator.onLine !== false) {
      void syncNow({ silent: true });
    } else {
      void refreshPending();
    }
  }, 180_000);

  return () => {
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    document.removeEventListener('visibilitychange', onVisibility);
    window.clearInterval(intervalId);
  };
}
