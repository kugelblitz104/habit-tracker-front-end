import axios from 'axios';
import { ApiError, OpenAPI, type Token } from '../api';
import { Refresh } from '../features/auth/api/refresh';

type TokenRefreshOptions = {
    getRefreshToken: () => string | null | Promise<string | null>;
    saveTokens: (tokens: Token) => void | Promise<void>;
    /** The server rejected the refresh token, so the user has to sign in again. */
    onSessionExpired: () => void | Promise<void>;
};

/**
 * On a 401, exchanges the refresh token for a new pair and retries the request.
 * Concurrent 401s share one refresh. A refresh that fails for any reason other
 * than a 401 (offline, rate limited) leaves the session alone. Returns a
 * function that uninstalls the interceptor.
 */
export const installTokenRefresh = ({
    getRefreshToken,
    saveTokens,
    onSessionExpired
}: TokenRefreshOptions): (() => void) => {
    let pending: Promise<string | null> | null = null;

    const refresh = async (): Promise<string | null> => {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) return null;
        try {
            const tokens = await Refresh({ refresh_token: refreshToken });
            // Signed out, or in as someone else, while the refresh was in flight.
            if ((await getRefreshToken()) !== refreshToken) return null;
            OpenAPI.TOKEN = tokens.access_token;
            await saveTokens(tokens);
            return tokens.access_token;
        } catch (error) {
            console.warn('Token refresh failed:', error);
            if (error instanceof ApiError && error.status === 401) {
                OpenAPI.TOKEN = undefined;
                await onSessionExpired();
            }
            return null;
        }
    };

    const id = axios.interceptors.response.use(undefined, async (error) => {
        const request = error.config;
        if (
            error.response?.status !== 401 ||
            request._retry ||
            request.url?.includes('/auth/refresh')
        ) {
            throw error;
        }
        request._retry = true;

        pending ??= refresh().finally(() => {
            pending = null;
        });
        const token = await pending;
        if (!token) throw error;
        request.headers.Authorization = `Bearer ${token}`;
        return axios(request);
    });
    return () => axios.interceptors.response.eject(id);
};
