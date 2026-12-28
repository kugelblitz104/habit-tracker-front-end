import { describe, expect, it } from 'vitest';
import { legibleOnDark, mixColors } from './color';

// Expected values are what Chromium paints for the same color-mix().
describe('legibleOnDark', () => {
    it.each([
        ['#7fa8c9', '#b8cfe2'],
        ['#4ade80', '#a9eeba'],
        ['#f472b6', '#feb4d7'],
        ['#94a3b8', '#c3ccd8'],
        ['#0000ff', '#6699ff']
    ])('lifts %s to %s', (color, lifted) => {
        expect(legibleOnDark(color)).toBe(lifted);
    });

    it('leaves a colour it cannot read alone', () => {
        expect(legibleOnDark('teal')).toBe('teal');
    });
});

describe('mixColors', () => {
    it.each([
        ['#4ade80', 0.7, '#ffffff', '#80e8a6'],
        ['#4ade80', 0.48, '#191d22', '#317a4f'],
        ['#f472b6', 0.76, '#14181d', '#be5c91']
    ])('mixes %s at %f into %s', (a, share, b, mixed) => {
        expect(mixColors(a, share, b)).toBe(mixed);
    });
});
