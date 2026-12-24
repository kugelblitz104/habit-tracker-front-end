import {
    DAY_QUALITY_WORDS,
    type DayQualityKey
} from '@kugelblitz104/habit-tracker-data/features/journal/utils/day-quality';

export type DayQualityGroup = {
    key: string;
    /** Shown beside the cluster, so the colour reads as a tone and not a score. */
    label: string;
    /** CSS colour for the group's chips. */
    color: string;
    qualities: readonly string[];
};

const GROUP_COLORS: Record<DayQualityKey, string> = {
    positive: 'var(--color-soon-dot)',
    neutral: 'var(--color-habit-label)',
    negative: 'var(--color-danger)'
};

/** The shared words with this app's colours; each group is labelled with its key. */
export const DAY_QUALITY_GROUPS: readonly DayQualityGroup[] = DAY_QUALITY_WORDS.map((group) => ({
    ...group,
    label: group.key,
    color: GROUP_COLORS[group.key]
}));

/** The vocabulary in picker order, derived so the words have one home. */
export const DAY_QUALITIES: readonly string[] = DAY_QUALITY_GROUPS.flatMap((group) => [
    ...group.qualities
]);

/** The group colour for a stored quality, or null for an unknown/absent one. */
export const dayQualityColor = (quality: string | null | undefined): string | null => {
    if (!quality) return null;
    const group = DAY_QUALITY_GROUPS.find((candidate) => candidate.qualities.includes(quality));
    return group?.color ?? null;
};
