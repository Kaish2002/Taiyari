import * as SecureStore from "expo-secure-store";
import type { TokenCache } from "@clerk/clerk-expo";

/**
 * SecureStore-backed TokenCache implementation for @clerk/clerk-expo.
 * Handles key persistence securely on iOS/Android native platforms.
 * Catches and logs errors gracefully so missing keychain access or unavailable
 * platform storage does not crash the application.
 */
export const tokenCache: TokenCache = {
  async getToken(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (err) {
      console.warn(`[tokenCache] Failed to get token for key "${key}":`, err);
      return null;
    }
  },

  async saveToken(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (err) {
      console.warn(`[tokenCache] Failed to save token for key "${key}":`, err);
    }
  },

  async clearToken(key: string): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (err) {
      console.warn(`[tokenCache] Failed to clear token for key "${key}":`, err);
    }
  },
};
