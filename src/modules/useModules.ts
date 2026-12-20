import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import {
  getActiveModules,
  isModuleEnabled,
  isModuleUnlocked,
  resolvePinnedModules
} from './entitlementService';
import { SAFA_MODULES, type SafaModuleDefinition } from './registry';

export function useModules() {
  const prefs = useLiveQuery(() => db.preferences.get('profile'));
  const entitlements = useLiveQuery(() =>
    db.moduleEntitlements.filter((e) => e.deletedAt === null).toArray()
  );

  const safeEntitlements = entitlements ?? [];
  const devUnlockAll = prefs?.devUnlockAll ?? true;

  const activeModules = getActiveModules(safeEntitlements, devUnlockAll);
  const pinnedModules = resolvePinnedModules(prefs, safeEntitlements, devUnlockAll);

  return {
    loading: entitlements === undefined,
    prefs,
    entitlements: safeEntitlements,
    devUnlockAll,
    allModules: SAFA_MODULES,
    activeModules,
    pinnedModules,
    checkUnlocked: (mod: SafaModuleDefinition) =>
      isModuleUnlocked(mod, safeEntitlements, devUnlockAll),
    checkEnabled: (mod: SafaModuleDefinition) => isModuleEnabled(mod, safeEntitlements)
  };
}
