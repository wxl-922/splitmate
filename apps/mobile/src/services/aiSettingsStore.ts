import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { AiSettings } from '../lib/aiSettings';

// The key lives in the iOS Keychain / Android Keystore, never in SQLite.
const STORAGE_KEY = 'splitmate.aiSettings';

type StoredAiSettings = Partial<AiSettings>;

// SecureStore has no web implementation; the browser build keeps it in localStorage.
const webStorage = {
  get: () => globalThis.localStorage?.getItem(STORAGE_KEY) ?? null,
  set: (value: string) => globalThis.localStorage?.setItem(STORAGE_KEY, value),
  remove: () => globalThis.localStorage?.removeItem(STORAGE_KEY),
};

export async function loadStoredAiSettings(): Promise<StoredAiSettings | null> {
  try {
    const raw =
      Platform.OS === 'web' ? webStorage.get() : await SecureStore.getItemAsync(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as StoredAiSettings;

    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveStoredAiSettings(settings: AiSettings) {
  const raw = JSON.stringify(settings);

  if (Platform.OS === 'web') {
    webStorage.set(raw);
    return;
  }

  await SecureStore.setItemAsync(STORAGE_KEY, raw, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  });
}

export async function clearStoredAiSettings() {
  if (Platform.OS === 'web') {
    webStorage.remove();
    return;
  }

  await SecureStore.deleteItemAsync(STORAGE_KEY);
}
