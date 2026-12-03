import type {
    HabitRead,
    TrackerCreate,
    TrackerLite,
    TrackerRead,
    TrackerUpdate
} from '../../../api';
import { toLocalDateString } from '../../../lib/date-utils';
import { DisplayStatus, TrackerStatus } from '../../../types/types';

// Re-export for backwards compatibility
export { toLocalDateString };

/**
 * Get the status of a tracker, optionally considering auto-skip eligibility.
 *
 * When autoSkipParams are provided, checks if the date qualifies for auto-skip.
 * Prefers `autoSkippedDates` — the server's `auto_skipped_dates`, computed against
 * full history — and only falls back to the local `isAutoSkipped` when that isn't
 * available, since the local version can only see the trackers it was handed.
 */
export const getTrackerDisplayStatus = (
    tracker: TrackerRead | TrackerLite | undefined,
    autoSkipParams?: {
        date: Date;
        trackers: (TrackerRead | TrackerLite)[];
        frequency: number;
        range: number;
        /** Local date strings from the server's `auto_skipped_dates`. */
        autoSkippedDates?: Set<string>;
    }
): DisplayStatus => {
    // If tracker exists with explicit state, use that
    if (tracker) {
        if (tracker.status === TrackerStatus.COMPLETED) return DisplayStatus.COMPLETED;
        if (tracker.status === TrackerStatus.SKIPPED) return DisplayStatus.SKIPPED;
    }

    // Check if this date qualifies for auto-skip
    if (autoSkipParams) {
        const { date, trackers, frequency, range, autoSkippedDates } = autoSkipParams;
        const autoSkipped = autoSkippedDates
            ? autoSkippedDates.has(toLocalDateString(date))
            : isAutoSkipped(date, trackers, frequency, range);
        if (autoSkipped) {
            return DisplayStatus.AUTO_SKIPPED;
        }
    }

    return DisplayStatus.NOT_COMPLETED;
};

/**
 * Resolve the display status for `date` from a tracker list: finds the tracker
 * for that date (if any) and folds in auto-skip eligibility. Shared by the
 * dashboard row, the detail calendar's day cells, and the Today panel's toggle
 * so all three read a date's status the same way.
 *
 * Pass `autoSkippedDates` (the `auto_skipped_dates` from the same trackers-lite
 * response) whenever it's available. Auto-skip depends on completions up to
 * `range - 1` days before the earliest rendered day, which a caller's own
 * tracker window generally doesn't contain — the server computes it against
 * full history instead. Note it reflects the last fetch, so an optimistic
 * toggle won't move auto-skip on *other* days until invalidation lands.
 */
export const getDisplayStatusForDate = (
    trackers: TrackerLite[],
    date: Date,
    habit: Pick<HabitRead, 'frequency' | 'range'>,
    autoSkippedDates?: Set<string>
): DisplayStatus => {
    const tracker = findTrackerByDate(trackers, date);
    return getTrackerDisplayStatus(tracker, {
        date,
        trackers,
        frequency: habit.frequency,
        range: habit.range,
        autoSkippedDates
    });
};

/** Stable, lowercase status token for the DOM and for tests. */
export const trackerStatusToken = (status: DisplayStatus): string =>
    ({
        [DisplayStatus.COMPLETED]: 'completed',
        [DisplayStatus.SKIPPED]: 'skipped',
        [DisplayStatus.AUTO_SKIPPED]: 'auto-skipped',
        [DisplayStatus.NOT_COMPLETED]: 'not-completed'
    })[status] ?? 'not-completed';

/**
 * How the day reads aloud: its CURRENT state, not the one a click produces.
 * The token with its hyphens opened out, so a screen reader says "not
 * completed" rather than depending on how it treats a hyphen.
 */
export const trackerStatusLabel = (status: DisplayStatus): string =>
    trackerStatusToken(status).replaceAll('-', ' ');

/**
 * Get the next state in the tracker status cycle
 * Cycles: not completed → completed → skipped → not completed
 */
export const getNextTrackerState = (
    tracker: TrackerRead | TrackerLite | undefined
): TrackerUpdate => {
    if (!tracker || tracker.status === TrackerStatus.NOT_COMPLETED) {
        return { status: TrackerStatus.COMPLETED };
    } else if (tracker.status === TrackerStatus.COMPLETED) {
        return { status: TrackerStatus.SKIPPED };
    } else {
        return { status: TrackerStatus.NOT_COMPLETED };
    }
};

/**
 * Create a new tracker object for a given habit and date
 */
export const createNewTracker = (
    habitId: number,
    date: Date,
    status: TrackerStatus = TrackerStatus.COMPLETED
): TrackerCreate => {
    return {
        habit_id: habitId,
        dated: toLocalDateString(date),
        status: status,
        note: ''
    };
};

/**
 * Find a tracker for a specific date from a list of trackers
 */
export const findTrackerByDate = (trackers: TrackerLite[], date: Date): TrackerLite | undefined => {
    const dateStr = toLocalDateString(date);
    return trackers.find((tracker) => tracker.dated === dateStr);
};

/**
 * Check if a date qualifies for auto-skip based on the habit's frequency/range settings.
 * Auto-skip means the user has already met their frequency goal within the range window,
 * so they don't need to complete the habit on this date to maintain their streak.
 *
 * Uses the same logic as the backend streak calculation:
 * - For each date, check the window from (date - range + 1) to date (inclusive)
 * - Count completions in that window (excluding the current date)
 * - If completions >= frequency, the streak continues (auto-skip eligible)
 *
 * Example: frequency=1, range=7, completed on Wed Dec 3rd
 * - On Dec 4th: window is Nov 28 - Dec 4, contains Dec 3rd completion → auto-skip
 * - On Dec 9th: window is Dec 3 - Dec 9, contains Dec 3rd completion → auto-skip
 * - On Dec 10th: window is Dec 4 - Dec 10, no completions → not auto-skip
 *
 * Note: For daily habits (frequency >= range), auto-skip never applies since you must
 * complete every day to meet the goal.
 */
export const isAutoSkipped = (
    date: Date,
    trackers: (TrackerRead | TrackerLite)[],
    frequency: number,
    range: number
): boolean => {
    // For daily habits (frequency >= range), you must complete every occurrence
    if (frequency >= range) {
        return false;
    }

    // Normalize current date to YYYY-MM-DD string (local timezone)
    const dateStr = toLocalDateString(date);

    // Calculate window start date string
    const windowStart = new Date(date);
    windowStart.setDate(date.getDate() - range + 1);
    const windowStartStr = toLocalDateString(windowStart);

    // Count completions in the window (excluding the current date)
    let completions = 0;
    for (const tracker of trackers) {
        if (!tracker.dated || tracker.status !== TrackerStatus.COMPLETED) continue;

        // Compare using string dates to avoid timezone issues
        // tracker.dated is already in YYYY-MM-DD format
        if (
            tracker.dated >= windowStartStr &&
            tracker.dated < dateStr &&
            tracker.status === TrackerStatus.COMPLETED
        ) {
            completions++;
        }
    }

    // If completions already meet or exceed frequency, the day is auto-skipped
    return completions >= frequency;
};
