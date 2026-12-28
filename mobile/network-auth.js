import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import authConfig from './auth-config';

export const supabase = createClient(authConfig.supabaseUrl, authConfig.publishableKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false
  }
});

export const PROFILE_THEMES = [
  { id: 'void_purple', name: 'Void Purple', browserTheme: 'void_purple' },
  { id: 'cosmic_garou', name: 'Cosmic Garou', browserTheme: 'cosmic_garou' },
  { id: 'gear5_luffy', name: 'Gear 5 Luffy', browserTheme: 'gear5_luffy' },
  { id: 'zoro', name: 'Zoro', browserTheme: 'zoro' }
];

export const THEME_SCOPE_KEY = `nocturn_theme_scope_${authConfig.appId}`;
export const LOCAL_THEME_KEY = `nocturn_local_theme_${authConfig.appId}`;

export function normalizeHandle(raw) {
  return String(raw ?? '').trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9_]/g, '').slice(0, 24);
}

export function formatProfileError(error, handle) {
  const message = (error?.message || '').toLowerCase();
  if (error?.code === '23505' || message.includes('duplicate key') || message.includes('profiles_handle_key')) {
    return handle ? `@${handle} is already claimed. Try another handle.` : 'That handle is already claimed. Try another one.';
  }
  if (error?.code === '22P02' || message.includes('invalid input')) {
    return 'Handle format is invalid. Use letters, numbers, or underscores.';
  }
  if (error?.code === '42501' || message.includes('row-level security')) {
    return 'Permission denied while updating your profile. Check the profile access policies.';
  }
  return "Couldn't save your profile right now. Please try again.";
}
