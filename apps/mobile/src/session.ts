import { OpenAPI } from '@kugelblitz104/habit-tracker-data/api';
import { Login } from '@kugelblitz104/habit-tracker-data/features/auth/api/login';
import { isTokenExpired } from '@kugelblitz104/habit-tracker-data/lib/token-utils';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

OpenAPI.BASE = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:8080';

const TOKEN_KEY = 'access_token';

// SecureStore has no web implementation; web is only used for quick previews.
const store =
    Platform.OS === 'web'
        ? {
              getItemAsync: async (key: string) => localStorage.getItem(key),
              setItemAsync: async (key: string, value: string) => localStorage.setItem(key, value),
              deleteItemAsync: async (key: string) => localStorage.removeItem(key)
          }
        : SecureStore;

/** Restore a stored, unexpired token. Returns whether a session is active. */
export const restoreSession = async (): Promise<boolean> => {
    const token = await store.getItemAsync(TOKEN_KEY);
    if (!token || isTokenExpired(token)) return false;
    OpenAPI.TOKEN = token;
    return true;
};

export const signIn = async (username: string, password: string): Promise<void> => {
    const { access_token } = await Login(username, password);
    await store.setItemAsync(TOKEN_KEY, access_token);
    OpenAPI.TOKEN = access_token;
};

export const signOut = async (): Promise<void> => {
    OpenAPI.TOKEN = undefined;
    await store.deleteItemAsync(TOKEN_KEY);
};
