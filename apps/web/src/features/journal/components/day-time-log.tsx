import { useDayTimeLog } from '@kugelblitz104/habit-tracker-data/features/journal/hooks/use-day-record';
import { DayRow, DaySection } from './day-section';

type DayTimeLogProps = {
    profileId: number | null | undefined;
    /** The local day, `YYYY-MM-DD`. */
    date: string;
};

/**
 * Every session tracked on this day, in the order they were started.
 *
 * One row per entry rather than a per-project roll-up: a day holds a handful
 * of sessions, and what they were is more of the day's record than what they
 * totalled. The figure at the top carries the total.
 */
export const DayTimeLog = ({ profileId, date }: DayTimeLogProps) => {
    const day = useDayTimeLog({ profileId, date });

    return (
        <DaySection
            title='Time'
            meta={day.figure}
            isLoading={day.isLoading}
            isError={day.isError}
            isBusy={day.isPlaceholderData}
            errorMessage='Failed to load the time logged on this day.'
            emptyMessage='No time was logged on this day.'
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
