export type FrequencyPresetName = 'daily' | 'weekly' | 'monthly' | 'custom';

export type FrequencyPreset = {
    name: FrequencyPresetName;
    frequency: number;
    range: number;
};

/** The frequency choices in both apps' habit forms. Custom's numbers are only
 *  its starting point. */
export const FREQUENCY_PRESETS: FrequencyPreset[] = [
    { name: 'daily', frequency: 1, range: 1 },
    { name: 'weekly', frequency: 1, range: 7 },
    { name: 'monthly', frequency: 1, range: 30 },
    { name: 'custom', frequency: 3, range: 7 }
];

/**
 * The preset a habit's (frequency, range) belongs to. Any "n times every n
 * days" is daily, not only 1 and 1.
 */
export const frequencyPresetName = (frequency: number, range: number): FrequencyPresetName => {
    if (frequency === range) return 'daily';
    if (frequency === 1 && range === 7) return 'weekly';
    if (frequency === 1 && range === 30) return 'monthly';
    return 'custom';
};
