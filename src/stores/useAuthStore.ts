import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  user: User | null;
  initialized: boolean;
  isConfigured: boolean;
  setSession: (session: Session | null) => void;
  setInitialized: (initialized: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  initialized: false,
  isConfigured: isSupabaseConfigured,
  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null
    }),
  setInitialized: (initialized) => set({ initialized })
}));
