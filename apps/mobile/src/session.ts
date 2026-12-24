import { OpenAPI, type Token } from '@kugelblitz104/habit-tracker-data/api';
import { Login } from '@kugelblitz104/habit-tracker-data/features/auth/api/login';
import { Logout } from '@kugelblitz104/habit-tracker-data/features/auth/api/logout';
import { installTokenRefresh } from '@kugelblitz104/habit-tracker-data/lib/token-refresh';
import { isTokenExpired } from '@kugelblitz104/habit-tracker-data/lib/token-utils';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

OpenAPI.BASE = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';

// SecureStore has no web implementation; web is only used for quick previews.
const store =
    Platform.OS === 'web'
        ? {
              getItemAsync: async (key: string) => localStorage.getItem(key),
              setItemAsync: async (key: string, value: string) => localStorage.setItem(key, value),
              deleteItemAsync: async (key: string) => localStorage.removeItem(key)
          }
        : SecureStore;

const saveTokens = async ({ access_token, refresh_token }: Token): Promise<void> => {
    await store.setItemAsync(ACCESS_KEY, access_token);
    await store.setItemAsync(REFRESH_KEY, refresh_token);
};

/**
 * Restore a stored session. Returns whether one is active. The access token may
 * have expired; the first request then refreshes it.
 */
export const restoreSession = async (): Promise<boolean> => {
    const refreshToken = await store.getItemAsync(REFRESH_KEY);
    if (!refreshToken || isTokenExpired(refreshToken)) return false;
    OpenAPI.TOKEN = (await store.getItemAsync(ACCESS_KEY)) ?? undefined;
    return true;
};

/** Keep the access token fresh. Returns a function that stops doing so. */
export const keepSessionFresh = (onSessionExpired: () => Promise<void>): (() => void) =>
    installTokenRefresh({
        getRefreshToken: () => store.getItemAsync(REFRESH_KEY),
        saveTokens,
        onSessionExpired
    });

export const signIn = async (username: string, password: string): Promise<void> => {
    const tokens = await Login(username, password);
    await saveTokens(tokens);
    OpenAPI.TOKEN = tokens.access_token;
};

export const signOut = async (): Promise<void> => {
    // The client reads the token as the call starts, so it can be cleared straight after. Not
    // awaited, so being offline never blocks signing out. An expired session has no token.
    if (OpenAPI.TOKEN) void Logout();
    OpenAPI.TOKEN = undefined;
    await store.deleteItemAsync(ACCESS_KEY);
    await store.deleteItemAsync(REFRESH_KEY);
};
