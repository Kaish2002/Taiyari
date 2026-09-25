import "react-native-url-polyfill/auto";
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { AppState, AppStateStatus } from "react-native";
import { UserProfile } from "@shared/types";

const ExpoSecureStoreAdapter = {
  getItem: (key: string) => {
    return SecureStore.getItemAsync(key);
  },
  setItem: (key: string, value: string) => {
    return SecureStore.setItemAsync(key, value);
  },
  removeItem: (key: string) => {
    return SecureStore.deleteItemAsync(key);
  }
};

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co";
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

export type ClerkTokenGetter = () => Promise<string | null>;

let clerkTokenGetter: ClerkTokenGetter | null = null;

/**
 * Configure the Clerk token getter function for the Supabase client.
 * When set and returning a token, outgoing Supabase requests will attach
 * the Clerk JWT in the Authorization header.
 * When unset or returning null, requests fall back to Supabase native auth session or anon key.
 */
export const setClerkTokenGetter = (getter: ClerkTokenGetter | null): void => {
  clerkTokenGetter = getter;
};

export const getClerkTokenGetter = (): ClerkTokenGetter | null => {
  return clerkTokenGetter;
};

const customFetch: typeof fetch = async (input, init) => {
  if (clerkTokenGetter) {
    try {
      const token = await clerkTokenGetter();
      if (token) {
        const headers = new Headers(init?.headers);
        headers.set("Authorization", `Bearer ${token}`);
        return fetch(input, { ...init, headers });
      }
    } catch (err) {
      console.warn("[supabase] Error retrieving Clerk token for request:", err);
    }
  }
  return fetch(input, init);
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: "pkce"
  },
  global: {
    fetch: customFetch
  }
});

/**
 * Creates an isolated Supabase client configured with Clerk third-party authentication.
 * Note: supabase.auth cannot be accessed on clients initialized with the accessToken option.
 */
export const createClerkSupabaseClient = (getToken: () => Promise<string | null>) => {
  return createClient(supabaseUrl, supabaseAnonKey, {
    accessToken: getToken
  });
};

// Manage session auto-refresh based on AppState
AppState.addEventListener("change", (state: AppStateStatus) => {
  if (state === "active") {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
