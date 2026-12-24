/**
 * The day-quality vocabulary.
 *
 * These are semantic words, NOT a rating. A day can be productive and tiring
 * at once, so nothing here may render as stars, a slider or a 1-10 scale: any
 * such control forces a single axis onto a feeling that does not have one.
 * The wire type is `string` (the API stores plain text and validates
 * membership server-side), deliberately not a TS enum, so a word added
 * server-side needs no regenerated type here.
 */

export type DayQualityKey = 'positive' | 'neutral' | 'negative';

/**
 * The words in picker order, split into three tonal bands. Each app gives the
 * bands their colours: three hues rather than a ramp, which would read as a
 * scale.
 *
 * The words and their order mirror the server's `DayQuality` enum exactly. The
 * server validates membership, so a word offered here that it does not know is
 * a 422 on save.
 */
export const DAY_QUALITY_WORDS: readonly { key: DayQualityKey; qualities: readonly string[] }[] = [
    { key: 'positive', qualities: ['great', 'good', 'exciting', 'productive'] },
    // `busy` and `mixed` sit here rather than in either band: neither says
    // whether the day was good.
    { key: 'neutral', qualities: ['quiet', 'steady', 'busy', 'mixed'] },
    {
        key: 'negative',
        qualities: ['tiring', 'draining', 'frustrating', 'stressful', 'rough']
    }
];
