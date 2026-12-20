import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { db } from '@/db/db';
import { ensureInitialData } from '@/db/seed';
import {
  getActiveModules,
  resetModulePurchase,
  resolvePinnedModules,
  simulatePurchaseModule,
  togglePinnedModule
} from '@/modules/entitlementService';
import App from '@/App';

describe('Modular Super App Schema & Entitlements', () => {
  beforeEach(async () => {
    await db.preferences.clear();
    await db.moduleEntitlements.clear();
    await db.wallets.clear();
    await db.categories.clear();
    await ensureInitialData();
  });

  it('unlocks all 7 ready modules by default in devUnlockAll mode', async () => {
    const ents = await db.moduleEntitlements.toArray();
    const activeDev = getActiveModules(ents, true);
    expect(activeDev.map((m) => m.id)).toEqual([
      'rencana',
      'ibadah',
      'keuangan',
      'dapur',
      'usaha',
      'tantangan',
      'jurnal'
    ]);
  });

  it('locks paid modules when devUnlockAll is false and unlocks on simulated purchase', async () => {
    let ents = await db.moduleEntitlements.toArray();
    // Free core modules ('rencana', 'ibadah') remain unlocked when devUnlockAll = false
    expect(getActiveModules(ents, false).map((m) => m.id)).toEqual(['rencana', 'ibadah']);

    await simulatePurchaseModule('keuangan');
    ents = await db.moduleEntitlements.toArray();
    expect(getActiveModules(ents, false).map((m) => m.id)).toEqual([
      'rencana',
      'ibadah',
      'keuangan'
    ]);

    await resetModulePurchase('keuangan');
    ents = await db.moduleEntitlements.toArray();
    expect(getActiveModules(ents, false).map((m) => m.id)).toEqual(['rencana', 'ibadah']);
  });

  it('updates pinned mobile bottom-dock modules dynamically', async () => {
    await togglePinnedModule('dapur');
    const prefs = await db.preferences.get('profile');
    const ents = await db.moduleEntitlements.toArray();
    const pinned = resolvePinnedModules(prefs, ents, true);
    expect(pinned.map((m) => m.id)).toContain('dapur');
  });

  it('shows ModuleGate lock screen when devUnlockAll is OFF and unlocks on click', async () => {
    const user = userEvent.setup();
    await db.preferences.update('profile', { devUnlockAll: false });
    window.history.pushState({}, '', '/keuangan');

    render(<App />);

    expect(await screen.findByText(/Modul Terkunci/i)).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: /Simulasi Buka Modul Sekarang/i })
    );

    // Module unlocks immediately and renders Keuangan screen
    expect(await screen.findByRole('heading', { name: /^Keuangan$/i })).toBeInTheDocument();
  });

  it('switches modules from the Module Context Switcher inside a module', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/keuangan');

    render(<App />);
    expect(await screen.findByRole('heading', { name: /^Keuangan$/i })).toBeInTheDocument();

    const switcherBtns = screen.getAllByRole('button', {
      name: /Modul aktif Keuangan Syariah/i
    });
    await user.click(switcherBtns[0]);

    expect(await screen.findByRole('dialog', { name: /Pindah Modul Safa/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Dapur & Menu/i }));

    expect(await screen.findByRole('heading', { name: /Stok Dapur & Kulkas/i })).toBeInTheDocument();
  });

  it('launches a module from the Beranda Home Screen icon grid and transforms navigation into that module menu', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');

    render(<App />);
    expect(await screen.findByText(/Layanan & Modul Safa/i)).toBeInTheDocument();

    // Tap the Keuangan icon directly on Beranda Home Screen
    await user.click(screen.getByRole('button', { name: /Buka modul Keuangan Syariah/i }));
    expect(await screen.findByRole('heading', { name: /^Keuangan$/i })).toBeInTheDocument();

    // Both mobile bottom nav and sidebar now expose Keuangan's own dedicated menu
    const moduleMenus = screen.getAllByRole('navigation', { name: /Menu modul Keuangan Syariah/i });
    expect(moduleMenus.length).toBeGreaterThanOrEqual(1);

    // Return to Beranda via home button
    const backBtns = screen.getAllByRole('button', { name: /Kembali ke Beranda/i });
    await user.click(backBtns[0]);
    expect(await screen.findByText(/Layanan & Modul Safa/i)).toBeInTheDocument();
  });

  it('opens the left side module drawer via hamburger icon and navigates directly to a module', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/');

    render(<App />);
    const hamburgerBtn = await screen.findByRole('button', { name: /Buka menu samping modul/i });
    await user.click(hamburgerBtn);

    const drawer = await screen.findByRole('dialog', {
      name: /Menu samping dan daftar modul Safa/i
    });
    expect(drawer).toBeInTheDocument();

    const ibadahBtn = within(drawer).getByRole('button', { name: /Dzikir & Qur'an/i });
    await user.click(ibadahBtn);

    expect(await screen.findByRole('heading', { name: /Dzikir & Al-Qur'an/i })).toBeInTheDocument();
    expect(
      screen.queryByRole('dialog', { name: /Menu samping dan daftar modul Safa/i })
    ).not.toBeInTheDocument();
  });

  it('opens the left side drawer on left-edge swipe right and closes on swipe left', async () => {
    window.history.pushState({}, '', '/');
    render(<App />);
    expect(await screen.findByText(/Layanan & Modul Safa/i)).toBeInTheDocument();

    // Simulate left-edge swipe right (clientX 12 -> 96)
    fireEvent.touchStart(window, {
      touches: [{ clientX: 12, clientY: 220 }]
    });
    fireEvent.touchMove(window, {
      touches: [{ clientX: 96, clientY: 224 }]
    });
    fireEvent.touchEnd(window, {
      changedTouches: [{ clientX: 96, clientY: 224 }]
    });

    const drawer = await screen.findByRole('dialog', {
      name: /Menu samping dan daftar modul Safa/i
    });
    expect(drawer).toBeInTheDocument();

    // Simulate swipe left on the open drawer to close it
    fireEvent.touchStart(drawer, {
      touches: [{ clientX: 220, clientY: 220 }]
    });
    fireEvent.touchMove(drawer, {
      touches: [{ clientX: 110, clientY: 222 }]
    });
    fireEvent.touchEnd(drawer, {
      changedTouches: [{ clientX: 110, clientY: 222 }]
    });

    expect(
      screen.queryByRole('dialog', { name: /Menu samping dan daftar modul Safa/i })
    ).not.toBeInTheDocument();
  });
});
