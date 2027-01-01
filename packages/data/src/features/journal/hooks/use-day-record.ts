import type { HabitRead, TrackerRead } from '../../../api';
import { shiftDay } from '../../../lib/date-utils';
import { TrackerStatus } from '../../../types/types';
import { useCountdownCategories } from '../../countdowns/api/get-countdown-categories';
import { useCountdowns } from '../../countdowns/api/get-countdowns';
import { buildCategoryColorMap, colorOf } from '../../countdowns/utils/category-colors';
import { useHabits } from '../../habits/api/get-habits';
import { formatCompactTime } from '../../tasks/utils/task-format';
import { useEntryContextName } from '../../time-entries/hooks/use-entry-context-name';
import { useEntryProject } from '../../time-entries/hooks/use-entry-project';
import { formatHumanDuration } from '../../time-entries/utils/format-duration';
import { useDayTimeEntries } from '../api/get-day-time-entries';
import { useDayTrackers } from '../api/get-day-trackers';
import {
    byStartTime,
    countdownsOn,
    habitsExpectedOn,
    localClockLabel,
    totalTimeSeconds,
    trackerLookback
} from '../utils/day-summary';

/**
 * What happened on one day, worked out the same way for the web and mobile
 * journals. Each app draws the rows itself.
 */
type DayOptions = {
    profileId: number | null | undefined;
    /** The local day, `YYYY-MM-DD`. */
    date: string;
};

/** One line of the record. */
export type DayRecordRow = {
    id: number;
    color: string | undefined;
    title: string;
    trailing: string | null;
};

export type DayHabitRow = {
    tracker: TrackerRead;
    /** Undefined when the habit has been deleted. */
    habit: HabitRead | undefined;
    title: string;
};

type QueryFlags = { isLoading: boolean; isError: boolean; isPlaceholderData: boolean };

const combine = (...queries: QueryFlags[]): QueryFlags => ({
    isLoading: queries.some((query) => query.isLoading),
    isError: queries.some((query) => query.isError),
    /** The rows still belong to the day that was on screen before. */
    isPlaceholderData: queries.some((query) => query.isPlaceholderData)
});

/**
 * The habits marked on a day. The figure counts completions against the habits
 * the day actually asked for, not every habit in the profile.
 */
export const useDayHabits = ({ profileId, date }: DayOptions) => {
    const habitsQuery = useHabits({ profileId });
    const habits = habitsQuery.data?.habits ?? [];
    const trackersQuery = useDayTrackers({
        profileId,
        from: shiftDay(date, -trackerLookback(habits)),
        to: date,
        // The window is derived from the habits, so asking before they land
        // would fetch the wrong span and then refetch.
        enabled: habitsQuery.isSuccess
    });
    const trackers = trackersQuery.data ?? [];
    const byId = new Map(habits.map((habit) => [habit.id, habit]));
    const rows = trackers
        .filter((tracker) => tracker.dated === date)
        .map((tracker): DayHabitRow => {
            const habit = byId.get(tracker.habit_id);
            // A tracker whose habit is gone is still a real entry, so it says
            // so rather than vanishing.
            return { tracker, habit, title: habit?.name ?? 'Deleted habit' };
        });
    const expected = habitsExpectedOn(habits, trackers, date);
    const done = rows.filter(({ tracker }) => tracker.status === TrackerStatus.COMPLETED).length;

    return {
        ...combine(habitsQuery, trackersQuery),
        rows,
        figure: expected > 0 ? `${done}/${expected}` : null
    };
};

/** Every session tracked on a day, in the order they were started. */
export const useDayTimeLog = ({ profileId, date }: DayOptions) => {
    const query = useDayTimeEntries({ profileId, date });
    const contextNameFor = useEntryContextName({ profileId, includeProjects: true });
    const projectFor = useEntryProject({ profileId });
    const entries = byStartTime(query.data ?? []);
    const total = totalTimeSeconds(entries);

    return {
        ...combine(query),
        rows: entries.map((entry): DayRecordRow => ({
            id: entry.id,
            color: projectFor(entry)?.color ?? undefined,
            // Same naming rule as the timer page's log: the entry's own label,
            // else whatever it was attached to.
            title:
                entry.label?.trim() ||
                contextNameFor(entry) ||
                (localClockLabel(entry.started_at) ?? 'Untitled'),
            trailing: entry.is_running
                ? 'running'
                : formatHumanDuration(entry.duration_seconds ?? 0)
        })),
        figure: total > 0 ? formatHumanDuration(total) : null
    };
};

/**
 * The countdowns that landed on a day. Archived ones count too: a countdown is
 * usually archived once its day has passed.
 */
export const useDayCountdowns = ({ profileId, date }: DayOptions) => {
    const live = useCountdowns({ profileId });
    const archived = useCountdowns({ profileId, archived: true });
    const categories = useCountdownCategories({ profileId });
    const colors = buildCategoryColorMap(categories.data?.categories ?? []);
    const countdowns = countdownsOn(
        [...(live.data?.countdowns ?? []), ...(archived.data?.countdowns ?? [])],
        date
    );

    return {
        ...combine(live, archived, categories),
        rows: countdowns.map((countdown): DayRecordRow => ({
            id: countdown.id,
            color: colorOf(colors, countdown.category_id),
            title: countdown.title,
            trailing: formatCompactTime(countdown.target_time)
        })),
        figure: countdowns.length > 0 ? String(countdowns.length) : null
    };
};
