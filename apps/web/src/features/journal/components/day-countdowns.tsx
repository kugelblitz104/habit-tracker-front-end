import { useDayCountdowns } from '@kugelblitz104/habit-tracker-data/features/journal/hooks/use-day-record';
import { DayRow, DaySection } from './day-section';

type DayCountdownsProps = {
    profileId: number | null | undefined;
    /** The local day, `YYYY-MM-DD`. */
    date: string;
};

/**
 * The countdowns that landed on this day.
 *
 * Both lists are read, live and archived: a countdown is usually archived once
 * it has passed, so a day read back would otherwise lose the very events it
 * was about.
 */
export const DayCountdowns = ({ profileId, date }: DayCountdownsProps) => {
    const day = useDayCountdowns({ profileId, date });

    return (
        <DaySection
            title='Countdowns'
            meta={day.figure}
            isLoading={day.isLoading}
            isError={day.isError}
            errorMessage='Failed to load the countdowns for this day.'
            emptyMessage='Nothing was counting down to this day.'
            isEmpty={day.rows.length === 0}
        >
            {day.rows.map((row) => (
                <DayRow
                    key={row.id}
                    dotColor={row.color}
                    title={row.title}
                    trailing={row.trailing}
                />
            ))}
        </DaySection>
    );
};
