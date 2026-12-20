import { db } from '@/db/db';
import type { ModuleEntitlement, ModuleId, UserPreferences } from '@/db/types';
import { createId } from '@/utils/id';
import { SAFA_MODULES, type SafaModuleDefinition } from './registry';

export const DEFAULT_PINNED_MODULES: ModuleId[] = ['rencana', 'keuangan'];

/**
 * Ensure every registered module has a local entitlement row in Dexie.
 * During development/testing, ready modules are unlocked cleanly via devUnlockAll.
 */
export async function ensureModuleEntitlements(): Promise<void> {
  const now = Date.now();
  const existing = await db.moduleEntitlements.toArray();
  const existingMap = new Map(existing.map((e) => [e.moduleId, e]));

  const toAdd: ModuleEntitlement[] = [];
  SAFA_MODULES.forEach((mod, index) => {
    if (!existingMap.has(mod.id)) {
      const unlockedByDefault = mod.isCore || mod.availability === 'ready';
      toAdd.push({
        id: createId(),
        moduleId: mod.id,
        unlocked: unlockedByDefault,
        enabled: mod.availability === 'ready',
        source: mod.isCore ? 'free_core' : 'dev_unlock',
        purchasedAt: unlockedByDefault ? now : null,
        orderRef: unlockedByDefault && !mod.isCore ? 'DEV-TEST-UNLOCK' : null,
        orderIndex: index,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        syncStatus: 'local'
      });
    }
  });

  if (toAdd.length > 0) {
    await db.moduleEntitlements.bulkAdd(toAdd);
  }
}

/**
 * Check whether a module is currently accessible to the user.
 */
export function isModuleUnlocked(
  mod: SafaModuleDefinition,
  entitlements: ModuleEntitlement[],
  devUnlockAll: boolean
): boolean {
  if (mod.availability !== 'ready') return false;
  if (mod.isCore) return true;
  if (devUnlockAll) return true;
  const row = entitlements.find((e) => e.moduleId === mod.id && e.deletedAt === null);
  return Boolean(row?.unlocked && row.source !== 'dev_unlock');
}

/**
 * Check whether an unlocked module is enabled (visible in active module menus).
 */
export function isModuleEnabled(
  mod: SafaModuleDefinition,
  entitlements: ModuleEntitlement[]
): boolean {
  if (mod.isCore) return true;
  const row = entitlements.find((e) => e.moduleId === mod.id && e.deletedAt === null);
  return row ? row.enabled : mod.availability === 'ready';
}

/**
 * Return all ready modules that are unlocked and enabled for display in menus/switcher.
 */
export function getActiveModules(
  entitlements: ModuleEntitlement[],
  devUnlockAll: boolean
): SafaModuleDefinition[] {
  return SAFA_MODULES.filter(
    (mod) =>
      isModuleUnlocked(mod, entitlements, devUnlockAll) &&
      isModuleEnabled(mod, entitlements)
  );
}

/**
 * Resolve the 2 pinned module slots for the mobile bottom dock,
 * falling back cleanly if a pinned module was disabled or locked.
 */
export function resolvePinnedModules(
  prefs: UserPreferences | undefined,
  entitlements: ModuleEntitlement[],
  devUnlockAll: boolean
): SafaModuleDefinition[] {
  const active = getActiveModules(entitlements, devUnlockAll);
  const activeMap = new Map(active.map((m) => [m.id, m]));
  const desired = prefs?.pinnedModuleIds ?? DEFAULT_PINNED_MODULES;

  const picked: SafaModuleDefinition[] = [];
  for (const id of desired) {
    const mod = activeMap.get(id);
    if (mod && !picked.some((p) => p.id === mod.id)) {
      picked.push(mod);
    }
    if (picked.length === 2) break;
  }

  for (const mod of active) {
    if (picked.length >= 2) break;
    if (!picked.some((p) => p.id === mod.id)) {
      picked.push(mod);
    }
  }

  return picked;
}

/**
 * Simulate unlocking (purchasing) a module and persisting its receipt in Dexie.
 */
export async function simulatePurchaseModule(moduleId: ModuleId): Promise<ModuleEntitlement> {
  const now = Date.now();
  const existing = await db.moduleEntitlements.where('moduleId').equals(moduleId).first();
  const orderRef = `SAFA-SIM-${String(now).slice(-6)}`;

  if (existing) {
    const updated: ModuleEntitlement = {
      ...existing,
      unlocked: true,
      enabled: true,
      source: 'purchase',
      purchasedAt: now,
      orderRef,
      updatedAt: now,
      syncStatus: 'pending'
    };
    await db.moduleEntitlements.put(updated);
    return updated;
  }

  const created: ModuleEntitlement = {
    id: createId(),
    moduleId,
    unlocked: true,
    enabled: true,
    source: 'purchase',
    purchasedAt: now,
    orderRef,
    orderIndex: SAFA_MODULES.findIndex((m) => m.id === moduleId),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    syncStatus: 'pending'
  };
  await db.moduleEntitlements.add(created);
  return created;
}

/**
 * Lock a simulated purchase again (for testing the paywall flow during dev).
 */
export async function resetModulePurchase(moduleId: ModuleId): Promise<void> {
  const existing = await db.moduleEntitlements.where('moduleId').equals(moduleId).first();
  if (!existing) return;
  await db.moduleEntitlements.update(existing.id, {
    unlocked: false,
    source: 'dev_unlock',
    purchasedAt: null,
    orderRef: null,
    updatedAt: Date.now(),
    syncStatus: 'pending'
  });
}

/**
 * Toggle whether an unlocked module is visible in the active menu.
 */
export async function toggleModuleEnabled(moduleId: ModuleId, enabled: boolean): Promise<void> {
  const existing = await db.moduleEntitlements.where('moduleId').equals(moduleId).first();
  if (!existing) return;
  await db.moduleEntitlements.update(existing.id, {
    enabled,
    updatedAt: Date.now(),
    syncStatus: 'pending'
  });
}

/**
 * Pin or unpin a module in the mobile bottom dock (max 2 pinned slots).
 */
export async function togglePinnedModule(moduleId: ModuleId): Promise<ModuleId[]> {
  const prefs = await db.preferences.get('profile');
  const current = prefs?.pinnedModuleIds ?? DEFAULT_PINNED_MODULES;
  let next: ModuleId[];

  if (current.includes(moduleId)) {
    next = current.filter((id) => id !== moduleId);
    if (next.length === 0) next = ['rencana'];
  } else {
    next = [current[0] ?? 'rencana', moduleId].slice(-2) as ModuleId[];
    if (current.length < 2) {
      next = [...current, moduleId];
    } else {
      next = [current[1], moduleId];
    }
  }

  await db.preferences.update('profile', {
    pinnedModuleIds: next,
    updatedAt: Date.now()
  });
  return next;
}
