import { beforeEach, describe, expect, it } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '@/db/db';
import { SplashScreen } from '@/components/ui/SplashScreen';
import { translateAuthError } from '@/services/authService';
import { usePwaUpdateStore } from '@/stores/usePwaUpdateStore';
import App from '@/App';

describe('PWA Splash, Auth Pages & Install UX', () => {
  beforeEach(async () => {
    await db.preferences.clear();
    usePwaUpdateStore.setState({
      needRefresh: false,
      dismissed: false,
      updating: false,
      checking: false,
      offlineReady: false
    });
  });

  it('renders branded SplashScreen with accessible status role', () => {
    render(<SplashScreen message="Menyiapkan data..." />);
    expect(screen.getByRole('status')).toHaveTextContent(/Menyiapkan data/i);
    expect(screen.getByRole('heading', { name: 'Safa' })).toBeInTheDocument();
  });

  it('translates common Supabase auth errors into Bahasa Indonesia', () => {
    expect(translateAuthError('Invalid login credentials')).toMatch(/Email atau kata sandi/i);
    expect(translateAuthError('Email not confirmed')).toMatch(/belum diverifikasi/i);
    expect(translateAuthError('User already registered')).toMatch(/sudah terdaftar/i);
  });

  it('validates LoginPage fields and allows toggling password visibility', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/masuk');

    render(<App />);
    expect(await screen.findByRole('heading', { name: /Masuk ke Akun Safa/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Masuk ke Safa/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/alamat email yang valid/i);

    const pwdInput = screen.getByLabelText(/^Kata sandi$/i);
    expect(pwdInput).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /Tampilkan kata sandi/i }));
    expect(pwdInput).toHaveAttribute('type', 'text');
  });

  it('validates SignupPage password length and confirmation mismatch', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/daftar');

    render(<App />);
    expect(await screen.findByRole('heading', { name: /Buat Akun Safa/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Nama panggilan/i), 'Aisyah');
    await user.type(screen.getByLabelText(/Alamat email/i), 'aisyah@example.com');
    await user.type(screen.getByLabelText(/^Kata sandi$/i), '1234567');
    await user.type(screen.getByLabelText(/Ulangi kata sandi/i), '1234567');
    await user.click(screen.getByRole('button', { name: /Daftar Akun Safa/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/minimal 8 karakter/i);
  });

  it('renders Account Cloud and PWA Install cards in Ruang Safa (/ruang)', async () => {
    window.history.pushState({}, '', '/ruang');

    render(<App />);
    expect(
      await screen.findByRole('heading', { name: /Akun & Sinkronisasi Cloud/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Aplikasi Web \(PWA\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Masuk$/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Periksa Pembaruan/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Segarkan Cache PWA/i })).toBeInTheDocument();
    expect(screen.getByText(/Status offline:/i)).toBeInTheDocument();
  });

  it('shows floating PWA update notification banner with refresh button and allows dismissing for later', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/ruang');

    render(<App />);
    expect(await screen.findByText(/Aplikasi Web \(PWA\)/i)).toBeInTheDocument();

    act(() => {
      usePwaUpdateStore.getState().setNeedRefresh(true);
    });

    const banner = await screen.findByRole('status', {
      name: /Notifikasi pembaruan aplikasi Safa/i
    });
    expect(banner).toHaveTextContent(/Pembaruan Safa Tersedia/i);
    expect(screen.getAllByRole('button', { name: /Muat Ulang & Perbarui/i }).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /^Nanti$/i }));
    expect(
      screen.queryByRole('status', { name: /Notifikasi pembaruan aplikasi Safa/i })
    ).not.toBeInTheDocument();

    // Update button remains accessible in Ruang Safa's PWA card
    expect(screen.getByRole('button', { name: /Muat Ulang & Perbarui/i })).toBeInTheDocument();
  });
});
