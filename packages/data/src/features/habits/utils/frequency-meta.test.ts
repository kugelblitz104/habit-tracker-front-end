import { describe, expect, it } from 'vitest';
import { frequencyMeta } from './frequency-meta';

describe('frequencyMeta', () => {
    it.each([
        [1, 1, 'daily'],
        [7, 7, 'daily'],
        [3, 7, '3× / week'],
        [1, 30, '1× / month'],
        [2, 365, '2× / year'],
        [1, 14, '1× / 14d']
    ])('labels %i in %i days', (frequency, range, label) => {
        expect(frequencyMeta(frequency, range)).toBe(label);
    });
});
