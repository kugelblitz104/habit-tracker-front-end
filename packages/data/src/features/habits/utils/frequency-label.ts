import { frequencyPresetName } from './frequency-presets';

export const getFrequencyString = (frequency: number, range: number) => {
    const preset = frequencyPresetName(frequency, range);
    if (preset !== 'custom') return preset;
    return frequency === 1 ? `once every ${range} days` : `${frequency} times every ${range} days`;
};
