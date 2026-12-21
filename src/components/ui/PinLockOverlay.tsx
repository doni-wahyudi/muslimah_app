import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Backspace, LockSimple } from '@phosphor-icons/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/db';
import { MihrabCard } from './Card';
import { Button } from './Button';
import { FormField, INPUT_CLASS } from './FormField';
import { usePinStore } from '@/stores/usePinStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUiStore } from '@/stores/useUiStore';
import { disablePinLock, PIN_LENGTH, verifyPin } from '@/services/pinService';
import { signInWithEmail } from '@/services/authService';
import { assetUrl } from '@/utils/asset';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9']
] as const;

export function PinLockOverlay() {
  const locked = usePinStore((s) => s.locked);
  const lockoutUntil = usePinStore((s) => s.lockoutUntil);
  const setLocked = usePinStore((s) => s.setLocked);
  const registerFailedAttempt = usePinStore((s) => s.registerFailedAttempt);
  const clearFailedAttempts = usePinStore((s) => s.clearFailedAttempts);
  const authUser = useAuthStore((s) => s.user);
  const pushToast = useUiStore((s) => s.pushToast);

  const prefs = useLiveQuery(() => db.preferences.get('profile'));

  const [digits, setDigits] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [forgotOpen, setForgotOpen] = useState(false);
  const [recoveryPassword, setRecoveryPassword] = useState('');
  const [recovering, setRecovering] = useState(false);

  const lockoutRemainingSec =
    lockoutUntil && lockoutUntil > nowMs ? Math.ceil((lockoutUntil - nowMs) / 1000) : 0;

  useEffect(() => {
    if (!lockoutUntil || lockoutUntil <= Date.now()) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (t >= lockoutUntil) {
        clearFailedAttempts();
        setErrorMsg(null);
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [lockoutUntil, clearFailedAttempts]);

  const handleDigit = useCallback(
    async (digit: string) => {
      if (!locked || verifying || lockoutRemainingSec > 0) return;
      if (digits.length >= PIN_LENGTH) return;
      const next = `${digits}${digit}`;
      setDigits(next);
      setErrorMsg(null);

      if (next.length === PIN_LENGTH) {
        setVerifying(true);
        try {
          const valid = await verifyPin(next, prefs?.pinHash);
          if (valid) {
            setDigits('');
            setErrorMsg(null);
            setForgotOpen(false);
            setLocked(false);
          } else {
            const res = registerFailedAttempt();
            setDigits('');
            setNowMs(Date.now());
            if (res.lockedOut) {
              setErrorMsg('Terlalu banyak percobaan salah. Tunggu 30 detik lalu coba lagi.');
            } else {
              setErrorMsg(`PIN belum cocok. Sisa ${res.remainingAttempts} percobaan.`);
            }
          }
        } finally {
          setVerifying(false);
        }
      }
    },
    [digits, locked, verifying, lockoutRemainingSec, prefs?.pinHash, setLocked, registerFailedAttempt]
  );

  const handleBackspace = useCallback(() => {
    if (verifying) return;
    setDigits((prev) => prev.slice(0, -1));
    setErrorMsg(null);
  }, [verifying]);

  // Support physical keyboard input while lock screen is active
  useEffect(() => {
    if (!locked || forgotOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        void handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [locked, forgotOpen, handleDigit, handleBackspace]);

  if (!locked || !prefs?.pinEnabled || !prefs.pinHash) {
    return null;
  }

  const handleCloudPasswordRecovery = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser?.email) return;
    if (!recoveryPassword) {
      setErrorMsg('Masukkan kata sandi akun Safa Anda untuk mengatur ulang PIN.');
      return;
    }
    setRecovering(true);
    setErrorMsg(null);
    try {
      const res = await signInWithEmail(authUser.email, recoveryPassword);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Kata sandi akun belum cocok.');
        return;
      }
      await disablePinLock();
      setRecoveryPassword('');
      setForgotOpen(false);
      pushToast('Kunci PIN berhasil direset setelah verifikasi akun.', 'success');
    } finally {
      setRecovering(false);
    }
  };

  const handleLocalResetPin = async () => {
    await disablePinLock();
    setForgotOpen(false);
    setDigits('');
    setErrorMsg(null);
    pushToast('Kunci PIN lokal telah dinonaktifkan. Anda bisa membuat PIN baru di Pengaturan.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Layar kunci PIN Safa"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[var(--bg-canvas)] px-4 py-6 text-[var(--ink-primary)]"
    >
      <div className="w-full max-w-[390px]">
        <div className="mb-4 flex items-center justify-center gap-2.5">
          <img
            src={assetUrl('icons/safa-icon.svg')}
            alt="Ikon Safa"
            width={40}
            height={40}
          />
          <span className="font-display text-[1.45rem] font-semibold tracking-[-0.02em]">
            Safa
          </span>
        </div>

        <MihrabCard className="p-5 text-center sm:p-6">
          <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-[14px] bg-[var(--sage-soft)] text-[var(--sage)]">
            <LockSimple size={24} weight="duotone" aria-hidden="true" />
          </span>

          <h1 className="font-display m-0 text-[1.28rem] font-semibold">
            Ruang Pribadi Terkunci
          </h1>
          <p className="mb-4 mt-1 text-xs text-[var(--ink-muted)]">
            {forgotOpen
              ? 'Pulihkan akses jika Anda lupa PIN 6 digit'
              : `Masukkan PIN 6 digit untuk membuka catatan ${prefs.displayName}`}
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-[var(--r-input)] border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-xs text-[var(--danger)]"
            >
              {errorMsg}
            </div>
          )}

          {lockoutRemainingSec > 0 && (
            <p className="tabular mb-4 mt-0 text-xs font-semibold text-[var(--warning)]">
              Coba kembali dalam {lockoutRemainingSec} detik...
            </p>
          )}

          {forgotOpen ? (
            <div className="space-y-3 text-left">
              {authUser?.email ? (
                <form onSubmit={handleCloudPasswordRecovery} noValidate>
                  <p className="mb-2.5 mt-0 text-xs leading-relaxed text-[var(--ink-muted)]">
                    Verifikasi kata sandi akun <strong>{authUser.email}</strong> untuk mematikan
                    kunci PIN di perangkat ini dan cloud.
                  </p>
                  <FormField id="pin-recover-pwd" label="Kata sandi akun Safa">
                    <input
                      id="pin-recover-pwd"
                      type="password"
                      autoComplete="current-password"
                      className={INPUT_CLASS}
                      value={recoveryPassword}
                      onChange={(e) => setRecoveryPassword(e.target.value)}
                      placeholder="Masukkan kata sandi akun"
                    />
                  </FormField>
                  <div className="flex flex-col gap-2">
                    <Button type="submit" fullWidth disabled={recovering}>
                      {recovering ? 'Memverifikasi...' : 'Verifikasi & Reset PIN'}
                    </Button>
                    <Button
                      variant="secondary"
                      fullWidth
                      onClick={() => {
                        setForgotOpen(false);
                        setErrorMsg(null);
                      }}
                    >
                      Kembali ke Keypad PIN
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <p className="m-0 text-xs leading-relaxed text-[var(--ink-muted)]">
                    Karena perangkat ini sedang dalam Mode Lokal (belum masuk akun cloud), Anda
                    dapat menonaktifkan kunci PIN lokal sekarang tanpa menghapus catatan Anda.
                  </p>
                  <Button variant="danger" fullWidth onClick={() => void handleLocalResetPin()}>
                    Nonaktifkan Kunci PIN Lokal
                  </Button>
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => {
                      setForgotOpen(false);
                      setErrorMsg(null);
                    }}
                  >
                    Kembali ke Keypad PIN
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* 6-dot PIN progress indicator */}
              <div
                aria-label={`${digits.length} dari ${PIN_LENGTH} digit PIN terisi`}
                className="mb-5 flex items-center justify-center gap-3"
              >
                {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
                  const filled = idx < digits.length;
                  return (
                    <span
                      key={idx}
                      className={[
                        'h-3.5 w-3.5 rounded-full border transition-all duration-150',
                        filled
                          ? 'scale-110 border-[var(--accent)] bg-[var(--accent)]'
                          : 'border-[var(--border-control)] bg-[var(--bg-canvas)]'
                      ].join(' ')}
                    />
                  );
                })}
              </div>

              {/* 3x4 tactile numeric keypad */}
              <div className="mx-auto grid max-w-[276px] grid-cols-3 gap-2.5">
                {KEYPAD_ROWS.flat().map((n) => (
                  <button
                    key={n}
                    type="button"
                    disabled={verifying || lockoutRemainingSec > 0}
                    onClick={() => void handleDigit(n)}
                    className="font-display tabular flex min-h-[56px] items-center justify-center rounded-[var(--r-btn)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-xl font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)] active:scale-95"
                  >
                    {n}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setDigits('');
                    setErrorMsg(null);
                  }}
                  disabled={digits.length === 0 || verifying}
                  className="flex min-h-[56px] items-center justify-center rounded-[var(--r-btn)] border border-transparent bg-transparent text-xs font-semibold text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)]"
                >
                  Hapus
                </button>

                <button
                  type="button"
                  disabled={verifying || lockoutRemainingSec > 0}
                  onClick={() => void handleDigit('0')}
                  className="font-display tabular flex min-h-[56px] items-center justify-center rounded-[var(--r-btn)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-xl font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)] active:scale-95"
                >
                  0
                </button>

                <button
                  type="button"
                  aria-label="Hapus satu digit"
                  disabled={digits.length === 0 || verifying}
                  onClick={handleBackspace}
                  className="flex min-h-[56px] items-center justify-center rounded-[var(--r-btn)] border border-[var(--border-soft)] bg-[var(--bg-canvas)] text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] active:scale-95"
                >
                  <Backspace size={22} aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setForgotOpen(true);
                  setErrorMsg(null);
                }}
                className="mt-4 min-h-[40px] rounded-[var(--r-tag)] border-0 bg-transparent px-3 text-xs font-semibold text-[var(--accent)] underline underline-offset-4 hover:bg-[var(--accent-soft)]"
              >
                Lupa PIN?
              </button>
            </>
          )}
        </MihrabCard>
      </div>
    </div>
  );
}
