import { TrackerStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { Check, Minus, SkipForward } from 'lucide-react';
import { useDayHabits } from '@kugelblitz104/habit-tracker-data/features/journal/hooks/use-day-record';
import { DayRow, DaySection } from './day-section';

type DayHabitsProps = {
    profileId: number | null | undefined;
    /** The local day, `YYYY-MM-DD`. */
    date: string;
};

const MARK = {
    [TrackerStatus.COMPLETED]: { Icon: Check, label: 'Completed' },
    [TrackerStatus.SKIPPED]: { Icon: SkipForward, label: 'Skipped' },
    [TrackerStatus.NOT_COMPLETED]: { Icon: Minus, label: 'Not completed' }
} as const;

/**
 * The habit entries recorded on this day, one row per habit that was marked.
 *
 * The figure counts completions against the habits the day actually asked
 * for, not against every habit in the profile: a monthly habit kept last week
 * is auto-skipped today and drops out of the denominator, so four habits with
 * one of them already satisfied read as 1/3.
 *
 * Archived habits are out of the denominator but their entries still appear,
 * because retiring a habit does not unmake the days it was kept.
 */
export const DayHabits = ({ profileId, date }: DayHabitsProps) => {
    const day = useDayHabits({ profileId, date });

    return (
        <DaySection
            title='Habits'
            meta={day.figure}
            isLoading={day.isLoading}
            isError={day.isError}
            isBusy={day.isPlaceholderData}
            errorMessage='Failed to load the habit entries for this day.'
            emptyMessage='No habits were marked on this day.'
            isEmpty={day.rows.length === 0}
        >
            {day.rows.map(({ tracker, habit, title }) => {
                const { Icon, label } = MARK[tracker.status as keyof typeof MARK] ?? MARK[0];
                return (
                    <DayRow
                        key={tracker.id}
                        dotColor={habit?.color}
                        title={title}
                        struck={tracker.status === TrackerStatus.NOT_COMPLETED}
                        trailing={<Icon size={12} aria-label={label} />}
                    />
                );
            })}
        </DaySection>
    );
};
