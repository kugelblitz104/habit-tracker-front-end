import { describe, expect, it } from 'vitest';
import { cardAccent } from './countdown-colors';

describe('cardAccent', () => {
    const FALLBACK = 'var(--surface-card-border)';

    it('uses the group colour', () => {
        expect(cardAccent('#00FF00')).toBe('#00FF00');
    });

    it('falls back to the card border with no group colour', () => {
        expect(cardAccent(undefined)).toBe(FALLBACK);
    });
});
