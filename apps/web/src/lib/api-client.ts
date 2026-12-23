import { OpenAPI } from '@kugelblitz104/habit-tracker-data/api';
import { installTokenRefresh } from '@kugelblitz104/habit-tracker-data/lib/token-refresh';

// Configure the OpenAPI generated client
declare const __API_BASE_URL__: string;
OpenAPI.BASE = __API_BASE_URL__;

installTokenRefresh({
    getRefreshToken: () => localStorage.getItem('refresh_token'),
    saveTokens: ({ access_token, refresh_token }) => {
        localStorage.setItem('access_token', access_token);
        localStorage.setItem('refresh_token', refresh_token);
    },
    onSessionExpired: () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    }
});
