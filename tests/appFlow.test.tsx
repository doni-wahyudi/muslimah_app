import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '@/db/db';
import App from '@/App';

describe('Safa End-to-End UI Flows (Phase 0, 1 & 2)', () => {
  beforeEach(async () => {
    await db.preferences.clear();
    await db.dailyRoutines.clear();
    await db.routineLogs.clear();
    await db.tasks.clear();
    await db.haidCycles.clear();
    await db.focusSessions.clear();
    await db.wallets.clear();
    await db.categories.clear();
    await db.transactions.clear();
    await db.walletTransfers.clear();
    await db.billReminders.clear();
    await db.recurringRules.clear();
    await db.savingsGoals.clear();
    await db.debts.clear();
    await db.zakatRecords.clear();
    await db.quickTemplates.clear();
    window.history.pushState({}, '', '/');
  });

  it('renders Beranda, toggles Mode Haid, and adds a priority task via Catat Cepat', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(
      await screen.findByRole('heading', { name: /Assalamu'alaikum, Sahabat/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Waktu sholat berikutnya/i)).toBeInTheDocument();

    // Toggle Mode Haid ON
    await user.click(screen.getByRole('button', { name: /Mode Haid: Nonaktif/i }));
    expect(await screen.findByText(/Mode Haid aktif\./i)).toBeInTheDocument();

    // Open Catat Cepat and switch to Tambah Tugas
    const quickAddBtns = screen.getAllByRole('button', { name: /Catat cepat/i });
    await user.click(quickAddBtns[0]);
    expect(screen.getByRole('dialog', { name: /Catat Cepat/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Tambah Tugas/i }));

    // Empty form validation
    await user.click(screen.getByRole('button', { name: /Simpan Rencana/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/minimal 2 huruf/i);

    // Valid task submission
    await user.type(
      screen.getByLabelText(/Apa yang ingin diselesaikan/i),
      'Siapkan catatan kajian'
    );
    await user.click(screen.getByRole('button', { name: /Simpan Rencana/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /Catat Cepat/i })).not.toBeInTheDocument();
    });

    expect(await screen.findByText('Siapkan catatan kajian')).toBeInTheDocument();
  });

  it('navigates across Rencana tabs and shows Mode Haid alt titles', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /Assalamu'alaikum/i });
    await user.click(screen.getByRole('button', { name: /Mode Haid: Nonaktif/i }));

    const rencanaLinks = screen.getAllByRole('link', { name: /Rencana/i });
    await user.click(rencanaLinks[0]);

    expect(await screen.findByRole('heading', { name: /Rencana & Ibadah/i })).toBeInTheDocument();
    expect(await screen.findByText(/Dzikir Pagi & Doa Ketenangan/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Timer Fokus/i }));
    expect(await screen.findByText('25:00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Mulai Fokus/i }));
    expect(screen.getByRole('button', { name: /Jeda/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Jeda/i }));
  });

  it('records an income transaction and computes Zakat Maal in Keuangan', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /Assalamu'alaikum/i });

    // Navigate to Keuangan
    const keuanganLinks = screen.getAllByRole('link', { name: /Keuangan/i });
    await user.click(keuanganLinks[0]);
    expect(await screen.findByRole('heading', { name: /^Keuangan$/i })).toBeInTheDocument();

    // Open Catat Transaksi
    await user.click(screen.getByRole('button', { name: /^Catat Transaksi$/i }));
    expect(screen.getByRole('dialog', { name: /Catat Cepat/i })).toBeInTheDocument();

    // Select Pemasukan, enter amount & note
    await user.selectOptions(screen.getByLabelText(/Jenis transaksi/i), 'income');
    await user.type(screen.getByLabelText(/Nominal \(Rp\)/i), '5000000');
    await user.type(screen.getByLabelText(/Catatan singkat/i), 'Nafkah bulanan');
    await user.click(screen.getByRole('button', { name: /Simpan Transaksi/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /Catat Cepat/i })).not.toBeInTheDocument();
    });

    // Balance and recent transaction reflect Rp 5.000.000
    expect(await screen.findByText('Nafkah bulanan')).toBeInTheDocument();
    expect(screen.getAllByText(/Rp 5\.000\.000/).length).toBeGreaterThanOrEqual(1);

    // Switch to Zakat & Sedekah tab and test Zakat Maal calculator
    await user.click(screen.getByRole('tab', { name: /Zakat & Sedekah/i }));
    const wealthInput = await screen.findByLabelText(/Total harta simpanan/i);
    await user.type(wealthInput, '200000000');
    expect(await screen.findByText(/Wajib Zakat Maal \(2,5%\): Rp 5\.000\.000/i)).toBeInTheDocument();
  });
});
