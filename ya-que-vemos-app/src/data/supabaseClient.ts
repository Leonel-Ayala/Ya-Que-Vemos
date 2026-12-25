import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import { getDatabase } from './database';

function getSupabaseEnv(): { url: string; key: string } {
  const url = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const key = (process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  const { url, key } = getSupabaseEnv();
  return url.startsWith('https://') && key.length > 10;
}

/**
 * Custom auth session storage backed by SQLite (auth_storage table).
 * Avoids Android SecureStore's 2048-byte limit and extra native modules in Expo Go.
 */
const sqliteAuthStorage = {
  async getItem(key: string): Promise<string | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM auth_storage WHERE key = ?;',
      key
    );
    return row ? row.value : null;
  },
  async setItem(key: string, value: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'INSERT OR REPLACE INTO auth_storage (key, value) VALUES (?, ?);',
      key,
      value
    );
  },
  async removeItem(key: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM auth_storage WHERE key = ?;', key);
  },
};

let clientInstance: SupabaseClient | null = null;
let appStateListenerBound = false;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!clientInstance) {
    const { url, key } = getSupabaseEnv();
    clientInstance = createClient(url, key, {
      auth: {
        storage: sqliteAuthStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  if (!appStateListenerBound) {
    appStateListenerBound = true;
    AppState.addEventListener('change', (state) => {
      if (!clientInstance) return;
      if (state === 'active') {
        clientInstance.auth.startAutoRefresh();
      } else {
        clientInstance.auth.stopAutoRefresh();
      }
    });
  }
  return clientInstance;
}
