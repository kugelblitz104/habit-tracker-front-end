import { describe, expect, it } from 'vitest';
import { returnPath } from './login-return';

describe('returnPath', () => {
    it('goes back to the remembered page', () => {
        expect(returnPath({ returnTo: '/connect?request=abc' })).toBe('/connect?request=abc');
    });

    it('goes home when nothing was remembered', () => {
        expect(returnPath(null)).toBe('/');
        expect(returnPath({ other: 1 })).toBe('/');
    });
});
