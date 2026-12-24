import { describe, expect, it } from 'vitest';

import { upwardFrom } from './task-bands';

describe('upwardFrom', () => {
    it('never returns a negative index for short lists', () => {
        expect(upwardFrom(0)).toBe(0);
        expect(upwardFrom(1)).toBe(0);
        expect(upwardFrom(2)).toBe(0);
    });

    it('opens the last two rows upward', () => {
        expect(upwardFrom(3)).toBe(1);
        expect(upwardFrom(10)).toBe(8);
        expect(10 - upwardFrom(10)).toBe(2);
    });

    it('clamps a nonsensical negative count to zero', () => {
        expect(upwardFrom(-5)).toBe(0);
    });
});
