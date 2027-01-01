import {
    useDayCreatedTasks,
    useDayTasks
} from '@kugelblitz104/habit-tracker-data/features/journal/api/get-day-tasks';
import {
    useDayCountdowns,
    useDayHabits,
    useDayTimeLog
} from '@kugelblitz104/habit-tracker-data/features/journal/hooks/use-day-record';
import {
    closedOnCreationDay,
    localClockLabel
} from '@kugelblitz104/habit-tracker-data/features/journal/utils/day-summary';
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

const Habits = (props: DayProps) => {
    const day = useDayHabits(props);
    return (
        <Section
            title='Habits'
            figure={day.figure}
            queries={[day]}
            empty='No habits were marked on this day.'
            rows={day.rows.map(({ tracker, habit, title }) => ({
                id: tracker.id,
                color: habit?.color,
                title,
                trailing: HABIT_MARKS[tracker.status ?? TrackerStatus.NOT_COMPLETED],
                onPress: habit && (() => router.push(`/habit/${habit.id}`))
            }))}
        />
    );
};

const TimeLog = (props: DayProps) => {
    const day = useDayTimeLog(props);
    return (
        <Section
            title='Time'
            figure={day.figure}
            queries={[day]}
            empty='No time was logged on this day.'
            rows={day.rows}
        />
    );
};

const Countdowns = (props: DayProps) => {
    const day = useDayCountdowns(props);
    return (
        <Section
            title='Countdowns'
            figure={day.figure}
            queries={[day]}
            empty='No countdowns landed on this day.'
            rows={day.rows.map((row) => ({
                ...row,
                onPress: () => router.push(`/countdown/${row.id}`)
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
