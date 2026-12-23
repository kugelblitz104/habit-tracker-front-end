import type { HabitKPIs, HabitRead, HabitStreak } from '@kugelblitz104/habit-tracker-data/api';
import { deleteHabit } from '@kugelblitz104/habit-tracker-data/features/habits/api/delete-habits';
import { useHabitKpis } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habit-kpis';
import { useHabitStreaks } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habit-streaks';
import { invalidateHabits } from '@kugelblitz104/habit-tracker-data/features/habits/api/query-keys';
import { useUpdateHabit } from '@kugelblitz104/habit-tracker-data/features/habits/api/update-habits';
import { getFrequencyString } from '@kugelblitz104/habit-tracker-data/features/habits/utils/frequency-label';
import {
    EVERY_DAY,
    formatReminder,
    weekdayColumns
} from '@kugelblitz104/habit-tracker-data/features/habits/utils/weekday-mask';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import {
    parseLocalDate,
    parseServerDate,
    toLocalDateString
} from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import type { ReactNode } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from './app-context';
import { Dot, formStyles } from './form-ui';
import { HabitCalendar } from './habit-calendar';
import { colors } from './theme';
import { useHabit } from './use-habit';
import { useToday } from './use-today';

const shortDate = (value: string) =>
    parseLocalDate(value.slice(0, 10)).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
    });

export const HabitDetail = ({ habitId }: { habitId: number }) => {
    const query = useHabit(habitId);
    if (query.data) return <Detail habit={query.data} />;
    return (
        <View style={formStyles.placeholder}>
            {query.error ? (
                <Text style={formStyles.error}>
                    {apiErrorMessage(query.error, 'Could not load this habit')}
                </Text>
            ) : (
                <ActivityIndicator color={colors.text} />
            )}
        </View>
    );
};

const Detail = ({ habit }: { habit: HabitRead }) => {
    const insets = useSafeAreaInsets();
    const queryClient = useQueryClient();
    const today = useToday();
    const { profile } = useApp();
    const weekStartMonday = profile?.week_start_monday ?? true;
    const accent = profile?.use_habit_color_accent ? habit.color : colors.accent;

    const kpis = useHabitKpis({ habitId: habit.id });
    const streaks = useHabitStreaks({ habitId: habit.id });
    const statsError = kpis.error ?? streaks.error;
    const updateHabit = useUpdateHabit();
    const removeHabit = useMutation({
        mutationFn: () => deleteHabit(habit.id),
        onSuccess: () => {
            void invalidateHabits(queryClient);
            router.back();
        },
        onError: (error) => Alert.alert(apiErrorMessage(error, 'Failed to delete habit'))
    });
    const busy = updateHabit.isPending || removeHabit.isPending;

    const confirmDelete = () =>
        Alert.alert(
            `Delete “${habit.name}”?`,
            'This permanently deletes the habit and all its history. To stop tracking it but keep the history, archive it instead.',
            [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete', style: 'destructive', onPress: () => removeHabit.mutate() }
            ]
        );

    const meta = [
        getFrequencyString(habit.frequency, habit.range),
        habit.reminder &&
            habit.reminder_time &&
            `reminder ${formatReminder(habit.reminder_time, habit.reminder_days ?? EVERY_DAY)}`,
        habit.category,
        `since ${parseServerDate(habit.created_date).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
        habit.archived && 'archived'
    ].filter(Boolean);

    return (
        <ScrollView
            keyboardShouldPersistTaps='handled'
            contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
            refreshControl={
                <RefreshControl
                    refreshing={false}
                    onRefresh={() => void queryClient.invalidateQueries()}
                />
            }
        >
            <Stack.Screen
                options={{
                    headerRight: () => (
                        <Pressable
                            accessibilityRole='button'
                            hitSlop={12}
                            onPress={() => router.push(`/habit/edit/${habit.id}`)}
                        >
                            <Text style={styles.edit}>Edit</Text>
                        </Pressable>
                    )
                }}
            />
            <View style={styles.header}>
                <Text accessibilityRole='header' style={styles.title}>
                    {habit.name}
                </Text>
                {habit.question !== '' && <Text style={formStyles.text}>{habit.question}</Text>}
                <View style={styles.meta}>
                    <Dot color={habit.color} />
                    <Text style={styles.metaText}>{meta.join(' · ')}</Text>
                </View>
            </View>

            {statsError && (
                <Text style={formStyles.error}>
                    {apiErrorMessage(statsError, 'Could not load statistics')}
                </Text>
            )}
            {kpis.data && <Stats kpis={kpis.data} />}

            <HabitCalendar
                habit={habit}
                today={today}
                weekStartMonday={weekStartMonday}
                accent={accent}
            />

            {kpis.data && (
                <Panel title='By weekday'>
                    <View style={styles.weekdays}>
                        {weekdayColumns(weekStartMonday).map((day) => {
                            const percent = Math.round(
                                (kpis.data.weekday_completion_rates[day.py] ?? 0) * 100
                            );
                            return (
                                <View
                                    key={day.py}
                                    accessible
                                    accessibilityLabel={`${day.name}: ${percent}%`}
                                    style={styles.weekday}
                                >
                                    <View style={styles.barTrack}>
                                        <View
                                            style={{
                                                height: `${percent}%`,
                                                backgroundColor: accent,
                                                borderRadius: 4
                                            }}
                                        />
                                    </View>
                                    <Text style={styles.metaText}>{day.label}</Text>
                                </View>
                            );
                        })}
                    </View>
                </Panel>
            )}

            {streaks.data && (
                <Streaks streaks={streaks.data} today={toLocalDateString(today)} accent={accent} />
            )}

            {habit.notes ? (
                <Panel title='Notes'>
                    <Text style={formStyles.text}>{habit.notes}</Text>
                </Panel>
            ) : null}

            <View style={formStyles.pair}>
                <Pressable
                    accessibilityRole='button'
                    disabled={busy}
                    onPress={() =>
                        updateHabit.mutate(
                            { habitId: habit.id, data: { archived: !habit.archived } },
                            {
                                onError: (error) =>
                                    Alert.alert(apiErrorMessage(error, 'Failed to update habit'))
                            }
                        )
                    }
                    style={formStyles.segment}
                >
                    <Text style={formStyles.text}>{habit.archived ? 'Unarchive' : 'Archive'}</Text>
                </Pressable>
                <Pressable
                    accessibilityRole='button'
                    disabled={busy}
                    onPress={confirmDelete}
                    style={formStyles.segment}
                >
                    <Text style={formStyles.error}>Delete</Text>
                </Pressable>
            </View>
        </ScrollView>
    );
};

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
    <View style={styles.panel}>
        <Text accessibilityRole='header' style={styles.panelTitle}>
            {title}
        </Text>
        {children}
    </View>
);

const Stats = ({ kpis }: { kpis: HabitKPIs }) => (
    <View style={styles.stats}>
        {[
            { label: 'Current streak', value: kpis.current_streak },
            { label: 'Longest streak', value: kpis.longest_streak },
            { label: 'Completions', value: kpis.total_completions },
            {
                label: 'Last done',
                value: kpis.last_completed_date ? shortDate(kpis.last_completed_date) : '–'
            },
            { label: '30 days', value: `${Math.round(kpis.thirty_day_completion_rate * 100)}%` },
            { label: 'Overall', value: `${Math.round(kpis.overall_completion_rate * 100)}%` }
        ].map(({ label, value }) => (
            <View key={label} accessible style={styles.stat}>
                <Text style={styles.statValue}>{value}</Text>
                <Text style={styles.metaText}>{label}</Text>
            </View>
        ))}
    </View>
);

type StreaksProps = { streaks: HabitStreak[]; today: string; accent: string };

const Streaks = ({ streaks, today, accent }: StreaksProps) => {
    const recent = streaks
        .filter((s) => s.length > 1)
        .slice(-6)
        .reverse();
    const longest = Math.max(...recent.map((s) => s.length));
    return (
        <Panel title='Recent streaks'>
            {recent.length === 0 && <Text style={styles.metaText}>No streaks yet</Text>}
            {recent.map((streak) => (
                <View key={streak.start_date} accessible style={styles.streak}>
                    <Text style={[styles.metaText, styles.streakLabel]}>
                        {streak.end_date === today ? 'now' : shortDate(streak.start_date)}
                    </Text>
                    <View style={styles.streakTrack}>
                        <View
                            style={{
                                width: `${Math.max((streak.length / longest) * 100, 4)}%`,
                                height: 16,
                                borderRadius: 4,
                                backgroundColor: accent
                            }}
                        />
                    </View>
                    <Text style={styles.streakLength}>{streak.length}</Text>
                </View>
            ))}
        </Panel>
    );
};

const styles = StyleSheet.create({
    content: { padding: 16, gap: 16 },
    edit: { color: colors.accent, fontSize: 16, fontWeight: '700' },
    header: { gap: 6 },
    title: { color: colors.text, fontSize: 22, fontWeight: '700' },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    metaText: { color: colors.muted, fontSize: 13, flexShrink: 1 },
    stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    stat: {
        flexGrow: 1,
        flexBasis: '30%',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: 8,
        paddingVertical: 12
    },
    statValue: { color: colors.text, fontSize: 22, fontWeight: '700' },
    panel: { backgroundColor: colors.surface, borderRadius: 8, padding: 12, gap: 8 },
    panelTitle: { color: colors.text, fontWeight: '600' },
    weekdays: { flexDirection: 'row', gap: 8 },
    weekday: { flex: 1, alignItems: 'center', gap: 4 },
    barTrack: { height: 80, width: 24, justifyContent: 'flex-end' },
    streak: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    streakLabel: { width: 52 },
    streakTrack: { flex: 1 },
    streakLength: { color: colors.text, minWidth: 28, textAlign: 'right' }
});
