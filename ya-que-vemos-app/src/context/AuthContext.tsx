import type { User } from '@supabase/supabase-js';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { mapSupabaseAuthError } from '../domain/authRules';
import { shouldResetLocalOnAccountChange } from '../domain/syncRules';
import { localStoreRepository } from '../data/localStoreRepository';
import { getSupabaseClient, isSupabaseConfigured } from '../data/supabaseClient';
import { pushProfile, syncDownUserData } from '../data/syncService';

export interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsEmailConfirmation?: boolean;
}

interface AuthContextValue {
  user: User | null;
  displayName: string | null;
  loading: boolean;
  syncing: boolean;
  lastSyncedAt: number | null;
  syncError: string | null;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (
    email: string,
    password: string,
    displayName?: string | null
  ) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<boolean>;
  updateDisplayName: (displayName: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isConfigured = isSupabaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const syncInFlightRef = useRef(false);

  const runSyncDown = useCallback(
    async (userId: string, fallbackName?: string | null): Promise<boolean> => {
      if (syncInFlightRef.current) {
        return false;
      }
      syncInFlightRef.current = true;
      setSyncing(true);
      setSyncError(null);
      try {
        const previousOwner = await localStoreRepository.getActiveUserId();
        if (shouldResetLocalOnAccountChange(previousOwner, userId)) {
          await localStoreRepository.resetLocalAccountDataToGuest();
        }
        const summary = await syncDownUserData(userId, fallbackName);
        setDisplayName(summary.displayName);
        setLastSyncedAt(Date.now());
        return true;
      } catch {
        setSyncError('No pudimos sincronizar ahora. Tus datos locales siguen disponibles.');
        return false;
      } finally {
        syncInFlightRef.current = false;
        setSyncing(false);
      }
    },
    []
  );

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) {
      setLoading(false);
      return;
    }

    let mounted = true;

    client.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return;
        const sessionUser = data.session?.user ?? null;
        setUser(sessionUser);
        if (sessionUser) {
          await runSyncDown(sessionUser.id);
        } else {
          const previousOwner = await localStoreRepository.getActiveUserId();
          if (shouldResetLocalOnAccountChange(previousOwner, null)) {
            await localStoreRepository.resetLocalAccountDataToGuest();
          }
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const { data: authListener } = client.auth.onAuthStateChange(
      (_event, session) => {
        if (!mounted) return;
        const nextUser = session?.user ?? null;
        setUser(nextUser);
        if (!nextUser) {
          setDisplayName(null);
          setLastSyncedAt(null);
          setSyncError(null);
        }
      }
    );

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [runSyncDown]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const client = getSupabaseClient();
      if (!client) {
        return {
          ok: false,
          error: 'Supabase no está configurado en este dispositivo.',
        };
      }
      const { data, error } = await client.auth.signInWithPassword({
        email,
        password,
      });
      if (error || !data.user) {
        return {
          ok: false,
          error: mapSupabaseAuthError(error?.message),
        };
      }
      setUser(data.user);
      await runSyncDown(data.user.id);
      return { ok: true };
    },
    [runSyncDown]
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      name?: string | null
    ): Promise<AuthActionResult> => {
      const client = getSupabaseClient();
      if (!client) {
        return {
          ok: false,
          error: 'Supabase no está configurado en este dispositivo.',
        };
      }
      const trimmedName = (name ?? '').trim() || null;
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: trimmedName
          ? { data: { display_name: trimmedName } }
          : undefined,
      });
      if (error) {
        return {
          ok: false,
          error: mapSupabaseAuthError(error.message),
        };
      }
      if (!data.session || !data.user) {
        return { ok: true, needsEmailConfirmation: true };
      }
      setUser(data.user);
      await runSyncDown(data.user.id, trimmedName);
      return { ok: true };
    },
    [runSyncDown]
  );

  const signOut = useCallback(async () => {
    const client = getSupabaseClient();
    if (client) {
      await client.auth.signOut().catch(() => {});
    }
    await localStoreRepository.resetLocalAccountDataToGuest();
    setUser(null);
    setDisplayName(null);
    setLastSyncedAt(null);
    setSyncError(null);
  }, []);

  const syncNow = useCallback(async (): Promise<boolean> => {
    if (!user) return false;
    return runSyncDown(user.id);
  }, [user, runSyncDown]);

  const updateDisplayName = useCallback(
    async (newName: string): Promise<boolean> => {
      if (!user) return false;
      const trimmed = newName.trim().slice(0, 60);
      const ok = await pushProfile(user.id, {
        displayName: trimmed.length > 0 ? trimmed : null,
      });
      if (ok) {
        setDisplayName(trimmed.length > 0 ? trimmed : null);
        setLastSyncedAt(Date.now());
      }
      return ok;
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        displayName,
        loading,
        syncing,
        lastSyncedAt,
        syncError,
        isConfigured,
        signIn,
        signUp,
        signOut,
        syncNow,
        updateDisplayName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.');
  }
  return ctx;
}
