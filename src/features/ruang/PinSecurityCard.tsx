import { useState, type FormEvent } from 'react';
import { Key, LockSimple, ShieldCheck } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { PaperCard } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusTag } from '@/components/ui/StatusTag';
import { ModalSheet } from '@/components/ui/ModalSheet';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { useAuthStore } from '@/stores/useAuthStore';
import { usePinStore } from '@/stores/usePinStore';
import { useUiStore } from '@/stores/useUiStore';
import {
  disablePinLock,
  isValidPinFormat,
  savePinLock,
  verifyPin
} from '@/services/pinService';

type PinModalMode = 'setup' | 'change' | 'disable' | null;

export function PinSecurityCard() {
  const prefs = useLiveQuery(() => db.preferences.get('profile'));
  const authUser = useAuthStore((s) => s.user);
  const setLocked = usePinStore((s) => s.setLocked);
  const pushToast = useUiStore((s) => s.pushToast);

  const [mode, setMode] = useState<PinModalMode>(null);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pinActive = Boolean(prefs?.pinEnabled && prefs?.pinHash);

  const openModal = (nextMode: PinModalMode) => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setErrorMsg(null);
    setMode(nextMode);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === 'change' || mode === 'disable') {
      if (!isValidPinFormat(currentPin)) {
        setErrorMsg('Masukkan PIN 6 digit yang sedang aktif.');
        return;
      }
      setSaving(true);
      try {
        const ok = await verifyPin(currentPin, prefs?.pinHash);
        if (!ok) {
          setErrorMsg('PIN saat ini belum cocok. Silakan coba lagi.');
          return;
        }
        if (mode === 'disable') {
          await disablePinLock();
          setMode(null);
          pushToast(
            authUser
              ? 'Kunci PIN dinonaktifkan dan disinkronkan ke cloud.'
              : 'Kunci PIN lokal berhasil dinonaktifkan.',
            'success'
          );
          return;
        }
      } finally {
        setSaving(false);
      }
    }

    if (mode === 'setup' || mode === 'change') {
      if (!isValidPinFormat(newPin)) {
        setErrorMsg('PIN baru harus terdiri dari 6 digit angka (0 sampai 9).');
        return;
      }
      if (newPin !== confirmPin) {
        setErrorMsg('Konfirmasi PIN tidak sama. Silakan ketik ulang.');
        return;
      }

      setSaving(true);
      try {
        await savePinLock(newPin);
        setMode(null);
        pushToast(
          authUser
            ? 'Kunci PIN 6 digit aktif dan hash terenkripsinya tersinkron ke Supabase.'
            : 'Kunci PIN 6 digit berhasil diaktifkan di perangkat ini.',
          'success'
        );
      } finally {
        setSaving(false);
      }
    }
  };

  const onlyDigits = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  return (
    <>
      <PaperCard>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--sage-soft)] text-[var(--sage)]">
              <ShieldCheck size={22} weight="duotone" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display m-0 text-[1.08rem] font-semibold">
                Kunci PIN Keamanan
              </h2>
              <span className="text-xs text-[var(--ink-muted)]">
                Lokal di perangkat &amp; tersinkron terenkripsi ke Supabase
              </span>
            </div>
          </div>
          <StatusTag tone={pinActive ? 'safe' : 'soon'}>
            {pinActive ? (authUser ? 'Aktif · Cloud' : 'Aktif · Lokal') : 'Nonaktif'}
          </StatusTag>
        </div>

        <p className="mb-3 mt-0 text-sm text-[var(--ink-muted)]">
          Lindungi catatan keuangan, siklus haid, dan jurnal pribadi dengan PIN 6 digit. Safa
          hanya menyimpan hash terenkripsi (PBKDF2-SHA256) tanpa pernah menyimpan angka PIN asli,
          dan otomatis mengunci ulang bila aplikasi ditinggal lebih dari 2 menit.
        </p>

        {pinActive ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setLocked(true)}>
              <LockSimple size={17} weight="bold" aria-hidden="true" />
              <span>Kunci Sekarang</span>
            </Button>
            <Button variant="secondary" onClick={() => openModal('change')}>
              <Key size={17} aria-hidden="true" />
              <span>Ubah PIN</span>
            </Button>
            <Button variant="ghost" onClick={() => openModal('disable')}>
              Matikan Kunci PIN
            </Button>
          </div>
        ) : (
          <Button variant="primary" onClick={() => openModal('setup')}>
            <LockSimple size={17} weight="bold" aria-hidden="true" />
            <span>Aktifkan Kunci PIN (6 Digit)</span>
          </Button>
        )}
      </PaperCard>

      <ModalSheet
        open={mode !== null}
        onClose={() => setMode(null)}
        title={
          mode === 'setup'
            ? 'Aktifkan Kunci PIN 6 Digit'
            : mode === 'change'
              ? 'Ubah Kunci PIN Safa'
              : 'Matikan Kunci PIN'
        }
      >
        <form onSubmit={handleSubmit} noValidate>
          {errorMsg && (
            <div
              role="alert"
              className="mb-3 rounded-[var(--r-input)] border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]"
            >
              {errorMsg}
            </div>
          )}

          {(mode === 'change' || mode === 'disable') && (
            <FormField id="pin-current" label="PIN saat ini (6 digit)">
              <input
                id="pin-current"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                autoComplete="off"
                className={`${INPUT_CLASS} tabular tracking-[0.28em]`}
                value={currentPin}
                onChange={(e) => setCurrentPin(onlyDigits(e.target.value))}
                placeholder="••••••"
              />
            </FormField>
          )}

          {(mode === 'setup' || mode === 'change') && (
            <>
              <FormField
                id="pin-new"
                label="PIN baru (6 digit angka)"
                hint="Gunakan kombinasi angka yang mudah Anda ingat namun tidak mudah ditebak."
              >
                <input
                  id="pin-new"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  autoComplete="new-password"
                  className={`${INPUT_CLASS} tabular tracking-[0.28em]`}
                  value={newPin}
                  onChange={(e) => setNewPin(onlyDigits(e.target.value))}
                  placeholder="••••••"
                />
              </FormField>

              <FormField id="pin-confirm" label="Ulangi PIN baru (6 digit)">
                <input
                  id="pin-confirm"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  autoComplete="new-password"
                  className={`${INPUT_CLASS} tabular tracking-[0.28em]`}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(onlyDigits(e.target.value))}
                  placeholder="••••••"
                />
              </FormField>
            </>
          )}

          <Button
            type="submit"
            variant={mode === 'disable' ? 'danger' : 'primary'}
            fullWidth
            disabled={saving}
          >
            {saving
              ? 'Memproses...'
              : mode === 'setup'
                ? 'Simpan & Aktifkan PIN'
                : mode === 'change'
                  ? 'Simpan PIN Baru'
                  : 'Konfirmasi Matikan PIN'}
          </Button>
        </form>
      </ModalSheet>
    </>
  );
}
