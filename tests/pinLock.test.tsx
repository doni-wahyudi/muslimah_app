import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SupabaseClient } from '@supabase/supabase-js';
import { db } from '@/db/db';
import { ensureInitialData } from '@/db/seed';
import { hashPin, savePinLock, verifyPin } from '@/services/pinService';
import { runBidirectionalSync } from '@/services/cloudSyncService';
import { usePinStore } from '@/stores/usePinStore';
import App from '@/App';

function createPinSyncMockClient(remoteProfile: Record<string, unknown> | null) {
  const pushedProfiles: Array<Record<string, unknown>> = [];

  const client = {
    from: vi.fn((table: string) => {
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: remoteProfile, error: null })
            })
          }),
          upsert: async (payload: Record<string, unknown>) => {
            pushedProfiles.push(payload);
            return { error: null };
          }
        };
      }
      if (table === 'user_module_entitlements') {
        return {
          select: () => ({
            eq: () => ({
              returns: async () => ({ data: [], error: null })
            })
          }),
          upsert: async () => ({ error: null })
        };
      }
      if (table === 'user_sync_records') {
        const builder = {
          eq: () => builder,
          order: () => builder,
          gte: () => builder,
          returns: async () => ({ data: [], error: null })
        };
        return {
          select: () => builder,
          upsert: async () => ({ error: null })
        };
      }
      throw new Error(`Unexpected table ${table}`);
    })
  };

  return { client: client as unknown as SupabaseClient, pushedProfiles };
}

describe('PIN Lock Security & Supabase Cloud Sync', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await db.preferences.clear();
    await db.moduleEntitlements.clear();
    usePinStore.setState({
      pinEnabled: false,
      locked: false,
      failedAttempts: 0,
      lockoutUntil: null
    });
    await ensureInitialData();
  });

  it('hashes 6-digit PINs with unique random salts and verifies accurately', async () => {
    const h1 = await hashPin('246810');
    const h2 = await hashPin('246810');

    expect(h1).toMatch(/^v1:[0-9a-f]+:[0-9a-f]+$/);
    expect(h1).not.toContain('246810');
    expect(h1).not.toBe(h2);

    expect(await verifyPin('246810', h1)).toBe(true);
    expect(await verifyPin('246810', h2)).toBe(true);
    expect(await verifyPin('111111', h1)).toBe(false);
    expect(await verifyPin('123', h1)).toBe(false);
  });

  it('pushes local salted PIN hash to Supabase profiles and pulls newer remote PIN hash', async () => {
    await savePinLock('135790');
    const localAfterSave = await db.preferences.get('profile');
    expect(localAfterSave?.pinEnabled).toBe(true);
    expect(localAfterSave?.pinHash).toBeTruthy();

    // 1. Push local PIN to cloud
    const pushMock = createPinSyncMockClient(null);
    await runBidirectionalSync({ client: pushMock.client, userId: 'u-pin-1' });
    expect(pushMock.pushedProfiles.length).toBe(1);
    expect(pushMock.pushedProfiles[0].pin_enabled).toBe(true);
    expect(pushMock.pushedProfiles[0].pin_hash).toBe(localAfterSave?.pinHash);
    expect(typeof pushMock.pushedProfiles[0].pin_updated_at).toBe('number');

    // 2. Pull a newer PIN set on another device
    const remoteHash = await hashPin('987654');
    const newerTs = (localAfterSave?.pinUpdatedAt ?? Date.now()) + 50_000;
    const pullMock = createPinSyncMockClient({
      id: 'u-pin-1',
      display_name: 'Sahabat',
      city_id: 'jakarta',
      city_name: 'Jakarta',
      lat: -6.2088,
      lng: 106.8456,
      salary_day: 25,
      theme: 'light',
      low_energy_mode: false,
      hide_balances: false,
      arabic_font_scale: 'md',
      dev_unlock_all: true,
      pinned_module_ids: ['rencana', 'keuangan'],
      pin_enabled: true,
      pin_hash: remoteHash,
      pin_updated_at: newerTs,
      updated_at: new Date(newerTs).toISOString()
    });

    await runBidirectionalSync({ client: pullMock.client, userId: 'u-pin-1' });
    const updatedLocal = await db.preferences.get('profile');
    expect(updatedLocal?.pinEnabled).toBe(true);
    expect(await verifyPin('987654', updatedLocal?.pinHash)).toBe(true);
    expect(await verifyPin('135790', updatedLocal?.pinHash)).toBe(false);
  });

  it('sets up a 6-digit PIN in /ruang, locks immediately, rejects wrong PIN, and unlocks with correct PIN', async () => {
    const user = userEvent.setup();
    window.history.pushState({}, '', '/ruang');

    render(<App />);
    const activateBtn = await screen.findByRole('button', { name: /Aktifkan Kunci PIN \(6 Digit\)/i });
    await user.click(activateBtn);

    await user.type(screen.getByLabelText(/PIN baru \(6 digit angka\)/i), '246810');
    await user.type(screen.getByLabelText(/Ulangi PIN baru \(6 digit\)/i), '246810');
    await user.click(screen.getByRole('button', { name: /Simpan & Aktifkan PIN/i }));

    // Trigger immediate lock
    const lockNowBtn = await screen.findByRole('button', { name: /Kunci Sekarang/i });
    await user.click(lockNowBtn);

    const lockDialog = await screen.findByRole('dialog', { name: /Layar kunci PIN Safa/i });
    expect(lockDialog).toBeInTheDocument();

    // Enter wrong PIN (111111)
    const btn1 = within(lockDialog).getByRole('button', { name: '1' });
    for (let i = 0; i < 6; i += 1) {
      await user.click(btn1);
    }
    expect(await within(lockDialog).findByRole('alert')).toHaveTextContent(/PIN belum cocok/i);

    // Enter correct PIN (246810)
    for (const d of ['2', '4', '6', '8', '1', '0']) {
      await user.click(within(lockDialog).getByRole('button', { name: d }));
    }

    // Lock screen closes once verified
    await vi.waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /Layar kunci PIN Safa/i })
      ).not.toBeInTheDocument();
    });
  });
});
