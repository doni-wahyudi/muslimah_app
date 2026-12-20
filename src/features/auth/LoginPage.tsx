import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeSlash, SignIn } from '@phosphor-icons/react';
import { AuthLayout } from './AuthLayout';
import { FormField, INPUT_CLASS } from '@/components/ui/FormField';
import { Button } from '@/components/ui/Button';
import { isSupabaseConfigured } from '@/lib/supabase';
import { signInWithEmail } from '@/services/authService';
import { useUiStore } from '@/stores/useUiStore';

export function LoginPage() {
  const navigate = useNavigate();
  const pushToast = useUiStore((s) => s.pushToast);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }
    if (!password) {
      setErrorMsg('Masukkan kata sandi akun Anda.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signInWithEmail(email, password);
      if (!res.ok) {
        setErrorMsg(res.error ?? 'Gagal masuk. Silakan coba kembali.');
        return;
      }
      pushToast('Assalamu\'alaikum, selamat datang kembali di Safa.', 'success');
      navigate('/', { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Masuk ke Akun Safa"
      subtitle="Masuk untuk menyinkronkan catatan ibadah, keuangan, dan modul yang Anda miliki lintas perangkat."
    >
      {!isSupabaseConfigured && (
        <div
          role="status"
          className="mb-4 rounded-[var(--r-input)] border border-[var(--calm)]/40 bg-[var(--calm-soft)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-primary)]"
        >
          <strong className="text-[var(--calm)]">Server cloud belum terhubung.</strong> Tambahkan{' '}
          <code className="font-mono">VITE_SUPABASE_URL</code> dan{' '}
          <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> di GitHub Secrets untuk
          mengaktifkan login cloud. Anda tetap bisa memakai semua fitur secara lokal sekarang.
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
        <FormField id="login-email" label="Alamat email">
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            className={INPUT_CLASS}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
          />
        </FormField>

        <FormField id="login-password" label="Kata sandi">
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              className={`${INPUT_CLASS} pr-12`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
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

        <Button type="submit" fullWidth disabled={submitting}>
          <SignIn size={18} weight="bold" aria-hidden="true" />
          <span>{submitting ? 'Sedang memeriksa...' : 'Masuk ke Safa'}</span>
        </Button>
      </form>

      <div className="mt-4 space-y-2.5 border-t border-[var(--border-hairline)] pt-4 text-center">
        <p className="m-0 text-sm text-[var(--ink-muted)]">
          Belum punya akun?{' '}
          <Link
            to="/daftar"
            className="font-semibold text-[var(--accent)] underline underline-offset-4"
          >
            Daftar sekarang
          </Link>
        </p>
        <Button variant="secondary" fullWidth onClick={() => navigate('/')}>
          Lanjutkan Tanpa Akun (Mode Perangkat)
        </Button>
      </div>
    </AuthLayout>
  );
}
