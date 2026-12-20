import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle, Eye, EyeSlash, UserPlus } from '@phosphor-icons/react';
import { AuthLayout } from './AuthLayout';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { Button } from '@/components/ui/Button';
import { isSupabaseConfigured } from '@/lib/supabase';
import { signUpWithEmail } from '@/services/authService';
import { useUiStore } from '@/stores/useUiStore';

export function SignupPage() {
  const navigate = useNavigate();
  const pushToast = useUiStore((s) => s.pushToast);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!displayName.trim()) {
      setErrorMsg('Tuliskan nama panggilan Anda terlebih dahulu.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }
    if (password.length < 8) {
      setErrorMsg('Kata sandi minimal 8 karakter agar akun Anda aman.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak sama. Silakan periksa kembali.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signUpWithEmail({
        email,
        password,
        displayName
      });

      if (!res.ok) {
        setErrorMsg(res.error ?? 'Pendaftaran belum berhasil. Silakan coba lagi.');
        return;
      }

      if (res.needsEmailConfirmation) {
        setConfirmationSent(true);
        return;
      }

      pushToast('Alhamdulillah, akun Safa berhasil dibuat.', 'success');
      navigate('/', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmationSent) {
    return (
      <AuthLayout
        title="Periksa Kotak Masuk Anda"
        subtitle="Satu langkah lagi untuk mengaktifkan akun cloud Safa Anda."
      >
        <div
          role="status"
          className="mb-4 rounded-[var(--r-btn)] border border-[var(--sage)]/40 bg-[var(--sage-soft)] p-4 text-sm text-[var(--ink-primary)]"
        >
          <div className="mb-1.5 flex items-center gap-2 font-semibold text-[var(--sage)]">
            <CheckCircle size={20} weight="duotone" aria-hidden="true" />
            <span>Tautan verifikasi terkirim</span>
          </div>
          <p className="m-0 leading-relaxed">
            Kami telah mengirim tautan konfirmasi ke <strong>{email}</strong>. Buka email tersebut
            untuk mengaktifkan akun, lalu kembali masuk ke Safa.
          </p>
        </div>
        <div className="space-y-2.5">
          <Button fullWidth onClick={() => navigate('/masuk')}>
            Ke Halaman Masuk
          </Button>
          <Button variant="secondary" fullWidth onClick={() => navigate('/')}>
            Lanjut Gunakan Safa di Perangkat Ini
          </Button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Buat Akun Safa"
      subtitle="Daftar gratis untuk menyimpan cadangan data ibadah, rencana, dan keuangan Anda dengan aman."
    >
      {!isSupabaseConfigured && (
        <div
          role="status"
          className="mb-4 rounded-[var(--r-input)] border border-[var(--calm)]/40 bg-[var(--calm-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-primary)]"
        >
          <strong className="text-[var(--calm)]">Server cloud belum terhubung.</strong> Setelah Anda
          mengisi <code className="font-mono">VITE_SUPABASE_URL</code> dan{' '}
          <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> di GitHub Secrets, formulir ini
          otomatis terhubung ke proyek Supabase Anda.
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-4 rounded-[var(--r-input)] border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-sm text-[var(--danger)]"
        >
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <FormField id="signup-name" label="Nama panggilan">
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            className={INPUT_CLASS}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Contoh: Aisyah"
          />
        </FormField>

        <FormField id="signup-email" label="Alamat email">
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            className={INPUT_CLASS}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
          />
        </FormField>

        <FormField id="signup-password" label="Kata sandi" hint="Minimal 8 karakter">
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              className={`${INPUT_CLASS} pr-12`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              className="absolute right-1 top-1/2 inline-flex min-h-[40px] min-w-[40px] -translate-y-1/2 items-center justify-center rounded-[8px] text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)]"
            >
              {showPassword ? (
                <EyeSlash size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </FormField>

        <FormField id="signup-confirm" label="Ulangi kata sandi">
          <input
            id="signup-confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            className={INPUT_CLASS}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ketik ulang kata sandi"
          />
        </FormField>

        <Button type="submit" fullWidth disabled={submitting}>
          <UserPlus size={18} weight="bold" aria-hidden="true" />
          <span>{submitting ? 'Membuat akun...' : 'Daftar Akun Safa'}</span>
        </Button>
      </form>

      <div className="mt-4 space-y-2.5 border-t border-[var(--border-hairline)] pt-4 text-center">
        <p className="m-0 text-sm text-[var(--ink-muted)]">
          Sudah punya akun?{' '}
          <Link
            to="/masuk"
            className="font-semibold text-[var(--accent)] underline underline-offset-4"
          >
            Masuk di sini
          </Link>
        </p>
        <Button variant="secondary" fullWidth onClick={() => navigate('/')}>
          Lanjutkan Tanpa Akun (Mode Perangkat)
        </Button>
      </div>
    </AuthLayout>
  );
}
