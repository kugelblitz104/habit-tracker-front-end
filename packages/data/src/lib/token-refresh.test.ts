import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OpenAPI } from '../api';
import { installTokenRefresh } from './token-refresh';

const NEW_TOKENS = { access_token: 'new', refresh_token: 'refresh-2', token_type: 'bearer' };

describe('installTokenRefresh', () => {
    const originalAdapter = axios.defaults.adapter;
    let stored: string | null;
    let refreshCalls: number;
    let onRefresh: () => { status: number; data: unknown };
    let uninstall: () => void;
    const saveTokens = vi.fn();
    const onSessionExpired = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        stored = 'refresh-1';
        refreshCalls = 0;
        onRefresh = () => ({ status: 200, data: NEW_TOKENS });
        OpenAPI.TOKEN = 'old';
        axios.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
            let result = { status: 200, data: 'ok' as unknown };
            if (config.url?.includes('/auth/refresh')) {
                refreshCalls++;
                result = onRefresh();
            } else if (config.headers.Authorization !== 'Bearer new') {
                result = { status: 401, data: null };
            }
            const response = { ...result, statusText: '', headers: {}, config };
            if (result.status >= 400) {
                throw new AxiosError('failed', undefined, config, null, response);
            }
            return response;
        };
        uninstall = installTokenRefresh({
            getRefreshToken: () => stored,
            saveTokens,
            onSessionExpired
        });
    });

    afterEach(() => {
        uninstall();
        axios.defaults.adapter = originalAdapter;
        OpenAPI.TOKEN = undefined;
        vi.restoreAllMocks();
    });

    const get = () => axios.get('/habits', { headers: { Authorization: 'Bearer old' } });

    it('refreshes once for concurrent 401s and retries each request', async () => {
        const responses = await Promise.all([get(), get(), get()]);

        expect(responses.map((r) => r.data)).toEqual(['ok', 'ok', 'ok']);
        expect(refreshCalls).toBe(1);
        expect(saveTokens).toHaveBeenCalledExactlyOnceWith(NEW_TOKENS);
        expect(OpenAPI.TOKEN).toBe('new');
    });

    it('ends the session when the refresh token is rejected', async () => {
        onRefresh = () => ({ status: 401, data: null });

        await expect(get()).rejects.toMatchObject({ response: { status: 401 } });
        expect(onSessionExpired).toHaveBeenCalledOnce();
        expect(OpenAPI.TOKEN).toBeUndefined();
    });

    it('keeps the session when the refresh cannot reach the server', async () => {
        onRefresh = () => {
            throw new AxiosError('Network Error');
        };

        await expect(get()).rejects.toThrow();
        expect(onSessionExpired).not.toHaveBeenCalled();
        expect(OpenAPI.TOKEN).toBe('old');
    });

    it('does not restore a session that was signed out mid-refresh', async () => {
        onRefresh = () => {
            stored = null;
            return { status: 200, data: NEW_TOKENS };
        };

        await expect(get()).rejects.toThrow();
        expect(saveTokens).not.toHaveBeenCalled();
    });

    it('passes a 401 through when there is no refresh token', async () => {
        stored = null;

        await expect(get()).rejects.toMatchObject({ response: { status: 401 } });
        expect(refreshCalls).toBe(0);
        expect(onSessionExpired).not.toHaveBeenCalled();
    });
});
