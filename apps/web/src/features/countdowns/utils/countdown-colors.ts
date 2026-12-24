import type { CountdownGroup } from '@kugelblitz104/habit-tracker-data/features/countdowns/utils/countdown';

const GROUP_COLORS: Record<CountdownGroup, string> = {
    overdue: 'var(--color-danger)',
    today: 'var(--color-now-accent)',
    week: 'var(--color-soon-label)',
    later: 'var(--color-whenever-text)',
    past: 'var(--color-text-faint)'
};

/** Urgency accent color for a group (the hero number's color). */
export const groupColor = (group: CountdownGroup): string => GROUP_COLORS[group];

/**
 * Left-border accent for a countdown card: its group's colour, or the plain card
 * border when the countdown has no group or the group has no colour. A card
 * never carries a colour of its own, so a group's members always match.
 */
export const cardAccent = (categoryColor: string | undefined): string =>
    categoryColor ?? 'var(--surface-card-border)';
