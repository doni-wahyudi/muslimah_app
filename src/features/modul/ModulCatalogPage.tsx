import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle,
  Eye,
  EyeSlash,
  LockSimple,
  LockSimpleOpen,
  PushPin
} from '@phosphor-icons/react';
import { db } from '@/db/db';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { LoadingSkeleton } from '@/components/ui/StateViews';
import { useUiStore } from '@/stores/useUiStore';
import { formatRupiah } from '@/utils/currency';
import {
  MODULE_CATEGORY_LABELS,
  type ModuleCategory,
  type SafaModuleDefinition
} from '@/modules/registry';
import {
  resetModulePurchase,
  simulatePurchaseModule,
  toggleModuleEnabled,
  togglePinnedModule
} from '@/modules/entitlementService';
import { useModules } from '@/modules/useModules';
import { ModuleIcon } from '@/modules/ModuleIcon';

export function ModulCatalogPage() {
  const navigate = useNavigate();
  const pushToast = useUiStore((s) => s.pushToast);
  const {
    loading,
    allModules,
    entitlements,
    pinnedModules,
    devUnlockAll,
    checkUnlocked,
    checkEnabled
  } = useModules();

  const [categoryFilter, setCategoryFilter] = useState<'all' | ModuleCategory>('all');

  if (loading) {
    return <LoadingSkeleton label="Memuat katalog modul dan hak akses Safa..." />;
  }

  const pinnedIds = new Set(pinnedModules.map((m) => m.id));
  const filtered = allModules.filter(
    (m) => categoryFilter === 'all' || m.category === categoryFilter
  );

  const handleToggleDevUnlock = async () => {
    const next = !devUnlockAll;
    await db.preferences.update('profile', {
      devUnlockAll: next,
      updatedAt: Date.now()
    });
    pushToast(
      next
        ? 'Mode Uji Pengembang aktif: seluruh modul siap pakai dibuka.'
        : 'Mode Uji dimatikan: modul non-inti kini mengikuti status pembelian.',
      'success'
    );
  };

  const handlePin = async (mod: SafaModuleDefinition) => {
    const nextPinned = await togglePinnedModule(mod.id);
    const isNowPinned = nextPinned.includes(mod.id);
    pushToast(
      isNowPinned
        ? `"${mod.shortLabel}" disematkan ke bilah bawah ponsel.`
        : `"${mod.shortLabel}" dilepas dari bilah bawah ponsel.`
    );
  };

  const handleToggleVisible = async (mod: SafaModuleDefinition) => {
    const currentlyEnabled = checkEnabled(mod);
    await toggleModuleEnabled(mod.id, !currentlyEnabled);
    pushToast(
      !currentlyEnabled
        ? `"${mod.name}" ditampilkan kembali di menu aktif.`
        : `"${mod.name}" disembunyikan dari menu aktif.`
    );
  };

  const handleSimulateUnlock = async (mod: SafaModuleDefinition) => {
    await simulatePurchaseModule(mod.id);
    pushToast(`Modul "${mod.name}" berhasil dibuka (Simulasi Pembelian).`, 'success');
  };

  const handleResetLock = async (mod: SafaModuleDefinition) => {
    await resetModulePurchase(mod.id);
    pushToast(`Simulasi kunci ulang untuk "${mod.name}" diterapkan.`);
  };

  return (
    <div className="safa-page-enter space-y-5">
      <div>
        <h1 className="safa-h1">Katalog Modul Safa</h1>
        <p className="mb-0 mt-1 text-[0.84rem] text-[var(--ink-muted)]">
          Aktifkan fitur agar ikonnya tampil di layar Beranda. Setiap modul memiliki menu
          navigasinya sendiri saat dibuka.
        </p>
      </div>

      {/* Developer Testing Switch for Unlockable Modules */}
      <PaperCard className="border-[var(--sage)] bg-[var(--sage-soft)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display m-0 text-base font-semibold text-[var(--sage)]">
                Mode Pengembang &amp; Uji Pembukaan Fitur
              </h2>
              <StatusTag tone={devUnlockAll ? 'safe' : 'warn'} showIcon={false}>
                {devUnlockAll ? 'Semua Terbuka' : 'Uji Terkunci Aktif'}
              </StatusTag>
            </div>
            <p className="mb-0 mt-1 text-sm text-[var(--ink-primary)]">
              {devUnlockAll
                ? 'Seluruh modul yang sudah dibangun langsung terbuka untuk pengujian. Matikan sakelar ini jika Anda ingin mencoba tampilan kunci & simulasi pembelian modul.'
                : 'Mode pengujian kunci aktif. Modul non-inti menampilkan layar pratinjau pembukaan hingga Anda menekan Simulasi Buka Modul.'}
            </p>
          </div>
          <Button variant={devUnlockAll ? 'secondary' : 'primary'} onClick={() => void handleToggleDevUnlock()}>
            {devUnlockAll ? (
              <>
                <LockSimple size={17} aria-hidden="true" />
                <span>Uji Mode Terkunci</span>
              </>
            ) : (
              <>
                <LockSimpleOpen size={17} aria-hidden="true" />
                <span>Buka Semua (Mode Uji)</span>
              </>
            )}
          </Button>
        </div>
      </PaperCard>

      {/* Category Filters */}
      <div
        role="group"
        aria-label="Filter kategori modul"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        <button
          type="button"
          aria-pressed={categoryFilter === 'all'}
          onClick={() => setCategoryFilter('all')}
          className={[
            'min-h-[44px] shrink-0 rounded-[var(--r-input)] border px-3.5 py-2 text-sm font-semibold',
            categoryFilter === 'all'
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
              : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
          ].join(' ')}
        >
          Semua ({allModules.length})
        </button>
        {(Object.keys(MODULE_CATEGORY_LABELS) as ModuleCategory[]).map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={categoryFilter === cat}
            onClick={() => setCategoryFilter(cat)}
            className={[
              'min-h-[44px] shrink-0 rounded-[var(--r-input)] border px-3.5 py-2 text-sm font-semibold',
              categoryFilter === cat
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                : 'border-[var(--border-control)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
            ].join(' ')}
          >
            {MODULE_CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {/* Module Directory Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((mod) => {
          const unlocked = checkUnlocked(mod);
          const enabled = checkEnabled(mod);
          const isPinned = pinnedIds.has(mod.id);
          const entitlementRow = entitlements.find((e) => e.moduleId === mod.id);
          const isSimulatedPurchased = entitlementRow?.source === 'purchase';

          return (
            <PaperCard key={mod.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="mb-2.5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={[
                        'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--r-btn)]',
                        unlocked
                          ? 'bg-[var(--sage-soft)] text-[var(--sage)]'
                          : 'bg-[var(--bg-subtle)] text-[var(--ink-muted)]'
                      ].join(' ')}
                    >
                      <ModuleIcon iconKey={mod.iconKey} size={22} />
                    </span>
                    <div>
                      <h2 className="font-display m-0 text-[1.1rem] font-semibold">{mod.name}</h2>
                      <span className="text-xs text-[var(--ink-muted)]">
                        {MODULE_CATEGORY_LABELS[mod.category]}
                      </span>
                    </div>
                  </div>

                  {mod.availability === 'coming_soon' ? (
                    <StatusTag tone="soon">Segera hadir</StatusTag>
                  ) : mod.isCore ? (
                    <StatusTag tone="safe">Gratis Inti</StatusTag>
                  ) : unlocked ? (
                    <StatusTag tone="safe">
                      {isSimulatedPurchased ? 'Dimiliki (Uji)' : 'Terbuka (Mode Uji)'}
                    </StatusTag>
                  ) : (
                    <StatusTag tone="warn">
                      {mod.plannedPriceIdr
                        ? `Terkunci \u00B7 ${formatRupiah(mod.plannedPriceIdr)}`
                        : 'Terkunci'}
                    </StatusTag>
                  )}
                </div>

                <p className="mb-3 mt-0 text-sm text-[var(--ink-muted)]">{mod.description}</p>

                <ul className="mb-3 list-none space-y-1.5 p-0 text-xs text-[var(--ink-primary)]">
                  {mod.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <CheckCircle
                        size={15}
                        weight="duotone"
                        className="mt-0.5 shrink-0 text-[var(--sage)]"
                        aria-hidden="true"
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                {/* Direct jump into module's own internal menus */}
                {unlocked && enabled && mod.subMenus.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-hairline)] pt-2.5">
                    {mod.subMenus.map((sub) => (
                      <button
                        key={sub.route}
                        type="button"
                        onClick={() => navigate(sub.route)}
                        className="min-h-[34px] rounded-[var(--r-tag)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-3">
                {mod.availability === 'coming_soon' ? (
                  <span className="text-xs font-medium text-[var(--ink-muted)]">
                    Rencana harga buka sekali:{' '}
                    {mod.plannedPriceIdr ? formatRupiah(mod.plannedPriceIdr) : 'Gratis'} (simulasi
                    rencana, dapat berubah)
                  </span>
                ) : unlocked ? (
                  <>
                    <Button variant="primary" onClick={() => navigate(mod.route)}>
                      <span>Buka Modul</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Button>

                    {enabled && (
                      <Button
                        variant={isPinned ? 'secondary' : 'secondary'}
                        onClick={() => void handlePin(mod)}
                        aria-pressed={isPinned}
                      >
                        <PushPin
                          size={16}
                          weight={isPinned ? 'fill' : 'regular'}
                          className={isPinned ? 'text-[var(--accent)]' : ''}
                          aria-hidden="true"
                        />
                        <span>{isPinned ? 'Disematkan' : 'Sematkan'}</span>
                      </Button>
                    )}

                    {!mod.isCore && (
                      <Button variant="secondary" onClick={() => void handleToggleVisible(mod)}>
                        {enabled ? (
                          <>
                            <EyeSlash size={16} aria-hidden="true" />
                            <span>Sembunyikan</span>
                          </>
                        ) : (
                          <>
                            <Eye size={16} aria-hidden="true" />
                            <span>Tampilkan</span>
                          </>
                        )}
                      </Button>
                    )}

                    {!devUnlockAll && isSimulatedPurchased && !mod.isCore && (
                      <Button variant="ghost" onClick={() => void handleResetLock(mod)}>
                        Uji Kunci Ulang
                      </Button>
                    )}
                  </>
                ) : (
                  <Button variant="primary" onClick={() => void handleSimulateUnlock(mod)}>
                    <LockSimpleOpen size={17} aria-hidden="true" />
                    <span>
                      Simulasi Buka (
                      {mod.plannedPriceIdr ? formatRupiah(mod.plannedPriceIdr) : 'Gratis'})
                    </span>
                  </Button>
                )}
              </div>
            </PaperCard>
          );
        })}
      </div>
    </div>
  );
}
