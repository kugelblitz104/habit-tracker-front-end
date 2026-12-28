import { useCountdownCategories } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/get-countdown-categories';
import { useCountdowns } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/get-countdowns';
import {
    buildCategoryColorMap,
    colorOf
} from '@kugelblitz104/habit-tracker-data/features/countdowns/utils/category-colors';
import { countdownOccursOn } from '@kugelblitz104/habit-tracker-data/features/countdowns/utils/countdown';
import { useHabits } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habits';
import {
    useDayCreatedTasks,
    useDayTasks
} from '@kugelblitz104/habit-tracker-data/features/journal/api/get-day-tasks';
import { useDayTimeEntries } from '@kugelblitz104/habit-tracker-data/features/journal/api/get-day-time-entries';
import { useDayTrackers } from '@kugelblitz104/habit-tracker-data/features/journal/api/get-day-trackers';
import {
    closedOnCreationDay,
    habitsExpectedOn,
    localClockLabel,
    totalTimeSeconds
} from '@kugelblitz104/habit-tracker-data/features/journal/utils/day-summary';
import { formatCompactTime } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-format';
import { useEntryContextName } from '@kugelblitz104/habit-tracker-data/features/time-entries/hooks/use-entry-context-name';
import { useEntryProject } from '@kugelblitz104/habit-tracker-data/features/time-entries/hooks/use-entry-project';
import { formatHumanDuration } from '@kugelblitz104/habit-tracker-data/features/time-entries/utils/format-duration';
import { shiftDay } from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { TaskStatus, TrackerStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Dot } from './form-ui';
import { statusMeta } from './task-meta';
import { colors } from './theme';

type DayProps = { profileId: number | null; date: string };

/** What happened on the day: tasks, habits, tracked time and countdowns. */
export const JournalDayRecord = (props: DayProps) => (
    <>
        <CompletedTasks {...props} />
        <CreatedTasks {...props} />
        <Habits {...props} />
        <TimeLog {...props} />
        <Countdowns {...props} />
    </>
);

const CompletedTasks = ({ profileId, date }: DayProps) => {
    const query = useDayTasks({ profileId, date });
    const tasks = query.data ?? [];
    return (
        <Section
            title='Completed'
            figure={tasks.length || null}
            queries={[query]}
            empty='Nothing closed on this day.'
            rows={tasks.map((task) => ({
                id: task.id,
                color: statusMeta(task.status).color,
                title: task.title,
                struck: task.status === TaskStatus.CANCELLED,
                trailing: localClockLabel(task.closed_date),
                onPress: () => router.push(`/task/${task.id}`)
            }))}
        />
    );
};

const CreatedTasks = ({ profileId, date }: DayProps) => {
    const query = useDayCreatedTasks({ profileId, date });
    // A task created and finished the same day is listed under Completed only.
    const tasks = (query.data ?? []).filter((task) => !closedOnCreationDay(task, date));
    return (
        <Section
            title='Created'
            figure={tasks.length || null}
            queries={[query]}
            empty='No tasks created on this day.'
            rows={tasks.map((task) => ({
                id: task.id,
                color: statusMeta(task.status).color,
                title: task.title,
                struck: task.status === TaskStatus.CANCELLED,
                trailing: localClockLabel(task.created_date),
                onPress: () => router.push(`/task/${task.id}`)
            }))}
        />
    );
};

const HABIT_MARKS: Record<number, string> = {
    [TrackerStatus.COMPLETED]: 'done',
    [TrackerStatus.SKIPPED]: 'skipped',
    [TrackerStatus.NOT_COMPLETED]: 'missed'
};

const Habits = ({ profileId, date }: DayProps) => {
    const habitsQuery = useHabits({ profileId });
    const habits = habitsQuery.data?.habits ?? [];
    // Auto-skip looks back `range - 1` days, so the window fits the widest habit.
    const lookback = Math.max(0, ...habits.filter((h) => !h.archived).map((h) => h.range - 1));
    const trackersQuery = useDayTrackers({
        profileId,
        from: shiftDay(date, -lookback),
        to: date,
        enabled: habitsQuery.isSuccess
    });
    const trackers = trackersQuery.data ?? [];
    const marked = trackers.filter((tracker) => tracker.dated === date);
    const expected = habitsExpectedOn(habits, trackers, date);
    const done = marked.filter((tracker) => tracker.status === TrackerStatus.COMPLETED).length;

    return (
        <Section
            title='Habits'
            figure={expected > 0 ? `${done}/${expected}` : null}
            queries={[habitsQuery, trackersQuery]}
            empty='No habits were marked on this day.'
            rows={marked.map((tracker) => {
                const habit = habits.find((h) => h.id === tracker.habit_id);
                return {
                    id: tracker.id,
                    color: habit?.color,
                    title: habit?.name ?? 'Deleted habit',
                    struck: tracker.status === TrackerStatus.NOT_COMPLETED,
                    trailing: HABIT_MARKS[tracker.status ?? TrackerStatus.NOT_COMPLETED],
                    onPress: habit && (() => router.push(`/habit/${habit.id}`))
                };
            })}
        />
    );
};

const TimeLog = ({ profileId, date }: DayProps) => {
    const query = useDayTimeEntries({ profileId, date });
    const contextName = useEntryContextName({ profileId, includeProjects: true });
    const projectOf = useEntryProject({ profileId });
    const entries = [...(query.data ?? [])].sort((a, b) =>
        a.started_at.localeCompare(b.started_at)
    );
    const total = totalTimeSeconds(entries);
    return (
        <Section
            title='Time'
            figure={total > 0 ? formatHumanDuration(total) : null}
            queries={[query]}
            empty='No time was logged on this day.'
            rows={entries.map((entry) => ({
                id: entry.id,
                color: projectOf(entry)?.color,
                title:
                    entry.label?.trim() ||
                    contextName(entry) ||
                    (localClockLabel(entry.started_at) ?? 'Untitled'),
                trailing: entry.is_running
                    ? 'running'
                    : formatHumanDuration(entry.duration_seconds ?? 0)
            }))}
        />
    );
};

const Countdowns = ({ profileId, date }: DayProps) => {
    const live = useCountdowns({ profileId });
    // Archived ones count too: a countdown is usually archived once its day has passed.
    const archived = useCountdowns({ profileId, archived: true });
    const categories = useCountdownCategories({ profileId });
    const categoryColors = buildCategoryColorMap(categories.data?.categories ?? []);
    const countdowns = [...(live.data?.countdowns ?? []), ...(archived.data?.countdowns ?? [])]
        .filter((c) => countdownOccursOn(c.target_date, c.repeat, date))
        .sort((a, b) => (a.target_time ?? '').localeCompare(b.target_time ?? ''));
    return (
        <Section
            title='Countdowns'
            figure={countdowns.length || null}
            queries={[live, archived, categories]}
            empty='No countdowns landed on this day.'
            rows={countdowns.map((countdown) => ({
                id: countdown.id,
                color: colorOf(categoryColors, countdown.category_id),
                title: countdown.title,
                trailing: formatCompactTime(countdown.target_time),
                onPress: () => router.push(`/countdown/${countdown.id}`)
            }))}
        />
    );
};

type Row = {
    id: number;
    color?: string;
    title: string;
    struck?: boolean;
    trailing?: string | null;
    onPress?: () => void;
};

type SectionProps = {
    title: string;
    figure: string | number | null;
    queries: { isError: boolean; isLoading: boolean; isPlaceholderData: boolean }[];
    empty: string;
    rows: Row[];
};

const Section = ({ title, figure, queries, empty, rows }: SectionProps) => {
    const failed = queries.some((q) => q.isError);
    // Placeholder rows belong to the day that was on screen before.
    const loading = queries.some((q) => q.isLoading || q.isPlaceholderData);
    return (
        <View style={styles.section}>
            <Text accessibilityRole='header' style={styles.title}>
                {title} {!loading && figure != null && <Text style={styles.muted}>{figure}</Text>}
            </Text>
            {failed ? (
                <Text style={styles.error}>Could not load this section.</Text>
            ) : loading ? (
                <Text style={styles.muted}>Loading…</Text>
            ) : (
                rows.length === 0 && <Text style={styles.muted}>{empty}</Text>
            )}
            {!failed &&
                !loading &&
                rows.map((row) => (
                    <Pressable
                        key={row.id}
                        accessibilityRole={row.onPress ? 'button' : undefined}
                        disabled={!row.onPress}
                        onPress={row.onPress}
                        style={styles.row}
                    >
                        <Dot color={row.color ?? colors.border} />
                        <Text
                            numberOfLines={1}
                            style={[styles.rowTitle, row.struck && styles.struck]}
                        >
                            {row.title}
                        </Text>
                        <Text style={styles.muted}>{row.trailing}</Text>
                    </Pressable>
                ))}
        </View>
    );
};

const styles = StyleSheet.create({
    section: { backgroundColor: colors.surface, borderRadius: 8, padding: 12, gap: 4 },
    title: { color: colors.text, fontWeight: '600' },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
    rowTitle: { color: colors.text, flex: 1 },
    struck: { textDecorationLine: 'line-through', color: colors.muted },
    muted: { color: colors.muted },
    error: { color: colors.danger }
});
