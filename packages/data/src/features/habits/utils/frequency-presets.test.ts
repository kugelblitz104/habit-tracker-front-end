import { describe, expect, it } from 'vitest';
import { getFrequencyString } from './frequency-label';
import { FREQUENCY_PRESETS, frequencyPresetName } from './frequency-presets';

describe('frequencyPresetName', () => {
    it.each(FREQUENCY_PRESETS)('recognises the $name preset', ({ name, frequency, range }) => {
        expect(frequencyPresetName(frequency, range)).toBe(name);
    });

    it('treats n times every n days as daily', () => {
        expect(frequencyPresetName(7, 7)).toBe('daily');
    });

    it('treats anything else as custom', () => {
        expect(frequencyPresetName(1, 14)).toBe('custom');
        expect(frequencyPresetName(7, 1)).toBe('custom');
    });
});

describe('getFrequencyString', () => {
    it('names the presets and spells out the rest', () => {
        expect(getFrequencyString(7, 7)).toBe('daily');
        expect(getFrequencyString(1, 7)).toBe('weekly');
        expect(getFrequencyString(1, 30)).toBe('monthly');
        expect(getFrequencyString(1, 14)).toBe('once every 14 days');
        expect(getFrequencyString(3, 7)).toBe('3 times every 7 days');
    });
});
