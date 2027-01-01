import { AxiosError } from 'axios';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../api';
import { apiErrorMessage } from './api-error-message';

const apiError = (body: unknown) =>
    new ApiError(
        { method: 'GET', url: '/tasks/' },
        { url: '/tasks/', ok: false, status: 500, statusText: 'Internal Server Error', body },
        'Internal Server Error'
    );

describe('apiErrorMessage', () => {
    it("uses the server's reason", () => {
        expect(apiErrorMessage(apiError({ detail: 'Name is taken' }), 'Failed')).toBe(
            'Name is taken'
        );
    });

    it('joins validation messages', () => {
        const error = apiError({ detail: [{ msg: 'Too long' }, { msg: 'Bad date' }] });
        expect(apiErrorMessage(error, 'Failed')).toBe('Too long; Bad date');
    });

    it('uses the fallback when the server gave no reason', () => {
        expect(apiErrorMessage(apiError('<html>'), 'Failed to add task')).toBe(
            'Failed to add task'
        );
    });

    it('uses the fallback when the server was not reached', () => {
        expect(apiErrorMessage(new AxiosError('Network Error'), 'Failed to add task')).toBe(
            'Failed to add task'
        );
    });

    it('uses the message of an error thrown by the app', () => {
        expect(apiErrorMessage(new Error('Not a backup file'), 'Failed')).toBe('Not a backup file');
    });
});
