import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useSyncStore } from '@/stores/useSyncStore';
import { db } from '@/db/db';
import { getSavedLastSyncedAt, syncNow } from './cloudSyncService';

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

export function translateAuthError(rawMessage: string): string {
  const msg = rawMessage.toLowerCase();
  if (msg.includes('invalid login credentials')) {
    return 'Email atau kata sandi belum cocok. Silakan periksa kembali.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email Anda belum diverifikasi. Cek kotak masuk atau folder spam untuk tautan verifikasi.';
  }
  if (msg.includes('user already registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.';
  }
  if (msg.includes('password should be at least')) {
    return 'Kata sandi minimal 8 karakter agar akun lebih aman.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Terlalu banyak percobaan dalam waktu singkat. Tunggu sebentar lalu coba lagi.';
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'Koneksi internet tidak stabil. Periksa jaringan Anda lalu coba lagi.';
  }
  return rawMessage || 'Terjadi kendala saat menghubungi server autentikasi.';
}

async function syncDisplayNameFromUser(user: {
  email?: string;
  user_metadata?: Record<string, unknown>;
} | null) {
  if (!user) return;
  const metaName =
    typeof user.user_metadata?.display_name === 'string'
      ? user.user_metadata.display_name.trim()
      : '';
  if (!metaName) return;
  const current = await db.preferences.get('profile');
  if (current && (current.displayName === 'Sahabat' || !current.displayName.trim())) {
    await db.preferences.update('profile', {
      displayName: metaName,
      updatedAt: Date.now()
    });
  }
}

export async function initAuthSession(): Promise<() => void> {
  const store = useAuthStore.getState();
  if (!isSupabaseConfigured || !supabase) {
    store.setSession(null);
    store.setInitialized(true);
    return () => {};
  }

  try {
    const { data } = await supabase.auth.getSession();
    store.setSession(data.session ?? null);
    await syncDisplayNameFromUser(data.session?.user ?? null);
    if (data.session?.user) {
      useSyncStore.getState().setLastSyncedAt(getSavedLastSyncedAt(data.session.user.id));
      if (useSyncStore.getState().autoSyncEnabled) {
        void syncNow({ silent: true });
      }
    }
  } catch {
    store.setSession(null);
  } finally {
    store.setInitialized(true);
  }

  const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
    useAuthStore.getState().setSession(session);
    void syncDisplayNameFromUser(session?.user ?? null);
    if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
      useSyncStore.getState().setLastSyncedAt(getSavedLastSyncedAt(session.user.id));
      if (event === 'SIGNED_IN' && useSyncStore.getState().autoSyncEnabled) {
        void syncNow({ silent: true });
      }
    } else if (!session) {
      useSyncStore.getState().resetSyncSession();
    }
  });

  return () => {
    sub.subscription.unsubscribe();
  };
}

export async function signInWithEmail(email: string, password: string): Promise<AuthActionResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error:
        'Konfigurasi Supabase belum terpasang (VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY). Anda tetap dapat menggunakan Mode Perangkat.'
    };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password
  });

  if (error) {
    return { ok: false, error: translateAuthError(error.message) };
  }

  useAuthStore.getState().setSession(data.session);
  await syncDisplayNameFromUser(data.user);
  if (data.user) {
    useSyncStore.getState().setLastSyncedAt(getSavedLastSyncedAt(data.user.id));
    void syncNow({ silent: true });
  }
  return { ok: true };
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  displayName: string;
}): Promise<AuthActionResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      error:
        'Konfigurasi Supabase belum terpasang (VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY). Anda tetap dapat menggunakan Mode Perangkat.'
    };
  }

  const cleanedName = params.displayName.trim() || 'Sahabat';
  const redirectUrl = `${window.location.origin}${import.meta.env.BASE_URL}`;

  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      data: {
        display_name: cleanedName
      },
      emailRedirectTo: redirectUrl
    }
  });

  if (error) {
    return { ok: false, error: translateAuthError(error.message) };
  }

  // Save display name locally right away for instant personalization
  const currentPrefs = await db.preferences.get('profile');
  if (currentPrefs) {
    await db.preferences.update('profile', {
      displayName: cleanedName,
      updatedAt: Date.now()
    });
  }

  if (data.session) {
    useAuthStore.getState().setSession(data.session);
    if (data.user) {
      void syncNow({ forceFullPush: true, silent: true });
    }
    return { ok: true, needsEmailConfirmation: false };
  }

  return { ok: true, needsEmailConfirmation: true };
}

export async function signOutUser(): Promise<AuthActionResult> {
  if (!isSupabaseConfigured || !supabase) {
    useAuthStore.getState().setSession(null);
    return { ok: true };
  }
  const { error } = await supabase.auth.signOut();
  if (error) {
    return { ok: false, error: translateAuthError(error.message) };
  }
  useAuthStore.getState().setSession(null);
  useSyncStore.getState().resetSyncSession();
  return { ok: true };
}
