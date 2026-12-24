import { describe, expect, it } from 'vitest';
import { matchByName } from './match-by-name';

describe('matchByName', () => {
    const items = [
        { id: 1, name: 'Marketing' },
        { id: 2, name: 'Work' },
        { id: 3, name: 'Work travel' }
    ];

    it('prefers an exact case-insensitive match over a prefix', () => {
        expect(matchByName(items, 'work')).toBe(2);
    });

    it('takes a unique prefix', () => {
        expect(matchByName(items, 'mark')).toBe(1);
        expect(matchByName(items, 'work t')).toBe(3);
    });

    it('is null for an ambiguous prefix or no match', () => {
        expect(matchByName(items, 'wo')).toBeNull();
        expect(matchByName(items, 'zzz')).toBeNull();
    });
});
