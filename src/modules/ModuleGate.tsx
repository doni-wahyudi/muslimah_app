import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CaretDown, CheckCircle, LockSimple, SquaresFour } from '@phosphor-icons/react';
import type { ModuleId } from '@/db/types';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { EditorialIllustration } from '@/components/ui/EditorialIllustration';
import { useUiStore } from '@/stores/useUiStore';
import { formatRupiah } from '@/utils/currency';
import { assetUrl } from '@/utils/asset';
import { getModuleById } from './registry';
import { MODULE_TONE_STYLES } from './moduleTones';
import { useModules } from './useModules';
import { simulatePurchaseModule } from './entitlementService';
import { ModuleIcon } from './ModuleIcon';

interface ModuleGateProps {
  moduleId: ModuleId;
  children: ReactNode;
}

/**
 * Protects modular routes with entitlement checks and renders a cohesive
 * top context bar allowing 1-tap switching to any other active module.
 */
export function ModuleGate({ moduleId, children }: ModuleGateProps) {
  const mod = getModuleById(moduleId);
  const navigate = useNavigate();
  const openModuleSwitcher = useUiStore((s) => s.openModuleSwitcher);
  const pushToast = useUiStore((s) => s.pushToast);
  const { checkUnlocked, devUnlockAll } = useModules();

  const unlocked = checkUnlocked(mod);

  const handleUnlock = async () => {
    await simulatePurchaseModule(mod.id);
    pushToast(`Modul "${mod.name}" berhasil dibuka (Simulasi Uji).`, 'success');
  };

  if (!unlocked) {
    return (
      <div className="safa-page-enter mx-auto max-w-[600px]">
        <PaperCard className="p-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink-muted)]">
              <LockSimple size={18} aria-hidden="true" />
              <span>Modul Terkunci</span>
            </span>
            <StatusTag tone="warn">
              {mod.plannedPriceIdr
                ? `Simulasi Buka Sekali: ${formatRupiah(mod.plannedPriceIdr)}`
                : 'Buka Sekali'}
            </StatusTag>
          </div>

          {mod.illustrationPath && mod.illustrationDims && (
            <div className="mx-auto my-4 max-w-[230px]">
              <EditorialIllustration
                src={assetUrl(mod.illustrationPath)}
                alt={`Ilustrasi modul ${mod.name}`}
                width={mod.illustrationDims.width}
                height={mod.illustrationDims.height}
              />
            </div>
          )}

          <h1 className="safa-h1 mb-2">{mod.name}</h1>
          <p className="mb-4 mt-0 text-sm text-[var(--ink-muted)]">{mod.description}</p>

          <ul className="ruled-list mb-5">
            {mod.highlights.map((item) => (
              <li key={item} className="ruled-item flex items-start gap-2.5 py-2 text-sm">
                <CheckCircle
                  size={18}
                  weight="duotone"
                  className="mt-0.5 shrink-0 text-[var(--sage)]"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-2.5">
            <Button variant="primary" onClick={() => void handleUnlock()}>
              Simulasi Buka Modul Sekarang (Uji Coba)
            </Button>
            <Button variant="secondary" onClick={() => navigate('/modul')}>
              <SquaresFour size={17} aria-hidden="true" />
              <span>Kembali ke Katalog Modul</span>
            </Button>
          </div>
        </PaperCard>
      </div>
    );
  }

  const toneStyle = MODULE_TONE_STYLES[mod.tileTone];

  return (
    <div>
      {/* Dedicated Module Context Bar (visible on sm+ where mobile header is hidden) */}
      <div
        className={[
          'mb-4 hidden flex-wrap items-center justify-between gap-2 rounded-[var(--r-btn)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 shadow-[var(--shadow-card)] sm:flex',
          toneStyle.barAccent
        ].join(' ')}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--r-tag)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Beranda</span>
          </button>
          <button
            type="button"
            onClick={openModuleSwitcher}
            aria-label={`Modul aktif ${mod.name}. Ketuk untuk pindah ke modul lain`}
            className="inline-flex min-h-[40px] items-center gap-2.5 rounded-[var(--r-input)] border border-transparent bg-transparent px-2 py-1 text-left transition-colors hover:border-[var(--border-soft)] hover:bg-[var(--bg-subtle)]"
          >
            <span
              className={[
                'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]',
                toneStyle.badge
              ].join(' ')}
            >
              <ModuleIcon iconKey={mod.iconKey} size={18} />
            </span>
            <span className="text-sm font-bold text-[var(--ink-primary)]">{mod.name}</span>
            <CaretDown size={15} weight="bold" className="text-[var(--ink-muted)]" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {devUnlockAll && !mod.isCore && (
            <StatusTag tone="safe" showIcon={false}>
              Mode Uji Terbuka
            </StatusTag>
          )}
          <button
            type="button"
            onClick={() => navigate('/modul')}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--r-tag)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
          >
            <SquaresFour size={15} aria-hidden="true" />
            <span>Katalog</span>
          </button>
        </div>
      </div>

      {children}
    </div>
  );
}
