import type { HabitKPIs, HabitRead, HabitStreak } from '@kugelblitz104/habit-tracker-data/api';
import { deleteHabit } from '@kugelblitz104/habit-tracker-data/features/habits/api/delete-habits';
import { useHabitKpis } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habit-kpis';
import { useHabitStreaks } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habit-streaks';
import { invalidateHabits } from '@kugelblitz104/habit-tracker-data/features/habits/api/query-keys';
import { useUpdateHabit } from '@kugelblitz104/habit-tracker-data/features/habits/api/update-habits';
import { frequencyMeta } from '@kugelblitz104/habit-tracker-data/features/habits/utils/frequency-meta';
import {
    EVERY_DAY,
    formatReminder,
    weekdayColumns
} from '@kugelblitz104/habit-tracker-data/features/habits/utils/weekday-mask';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import {
    dayDifference,
    parseLocalDate,
    parseServerDate,
    toLocalDateString
} from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import {
    Archive,
    ArchiveRestore,
    Bell,
    MessageCircleQuestion,
    Pencil,
    Trash
} from 'lucide-react-native';
import { Fragment } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { useApp } from './app-context';
import { formStyles, LoadState } from './form-ui';
import { HabitCalendar } from './habit-calendar';
import { detailAccent, habitColors, Panel, type DetailAccent } from './habit-ui';
import { colors } from './theme';
import { useHabit } from './use-habit';
import { useToday } from './use-today';

const relativeDay = (date: string, today: string) => {
    const days = dayDifference(today, date);
    return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days}d ago`;
};

const shortDate = (value: string) =>
    parseLocalDate(value.slice(0, 10)).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
    });

export const HabitDetail = ({ habitId }: { habitId: number }) => {
    const query = useHabit(habitId);
    if (query.data) return <Detail habit={query.data} />;
    return <LoadState error={query.error} fallback='Could not load this habit' />;
};

const Detail = ({ habit }: { habit: HabitRead }) => {
    const insets = useSafeAreaInsets();
    const queryClient = useQueryClient();
    const today = useToday();
    const { profile } = useApp();
    const weekStartMonday = profile?.week_start_monday ?? true;
    const accent = detailAccent(profile?.use_habit_color_accent ? habit.color : null);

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

    const since = parseServerDate(habit.created_date).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric'
    });
    const meta = [habit.category, `since ${since}`, habit.archived && 'archived'].filter(Boolean);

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
                            accessibilityLabel='Edit habit'
                            hitSlop={12}
                            onPress={() => router.push(`/habit/edit/${habit.id}`)}
                            style={styles.edit}
                        >
                            <Pencil size={16} color={colors.text} />
                        </Pressable>
                    )
                }}
            />
            <View style={styles.header}>
                <Text accessibilityRole='header' style={styles.title}>
                    {habit.name}
                </Text>
                {habit.question !== '' && (
                    <View style={styles.question}>
                        <MessageCircleQuestion size={14} color={colors.muted} />
                        <Text style={styles.questionText}>{habit.question}</Text>
                    </View>
                )}
                <View style={styles.meta}>
                    <View style={[styles.swatch, { backgroundColor: habit.color }]} />
                    <Text style={styles.metaText}>
                        {frequencyMeta(habit.frequency, habit.range)}
                    </Text>
                    {habit.reminder && habit.reminder_time && (
                        <>
                            <Text style={styles.separator}>·</Text>
                            <Bell size={12} color={habitColors.text} />
                            <Text style={styles.metaText}>
                                {formatReminder(
                                    habit.reminder_time,
                                    habit.reminder_days ?? EVERY_DAY
                                )}
                            </Text>
                        </>
                    )}
                    {meta.map((text) => (
                        <Fragment key={String(text)}>
                            <Text style={styles.separator}>·</Text>
                            <Text style={styles.metaText}>{text}</Text>
                        </Fragment>
                    ))}
                </View>
            </View>

            {statsError && (
                <Text style={formStyles.error}>
                    {apiErrorMessage(statsError, 'Could not load statistics')}
                </Text>
            )}
            {kpis.data && (
                <Stats kpis={kpis.data} today={toLocalDateString(today)} accent={accent} />
            )}

            <HabitCalendar
                habit={habit}
                today={today}
                weekStartMonday={weekStartMonday}
                accent={accent}
            />

            {kpis.data && (
                <Weekdays
                    rates={kpis.data.weekday_completion_rates}
                    weekStartMonday={weekStartMonday}
                    accent={accent}
                />
            )}

            {streaks.data && (
                <Streaks streaks={streaks.data} today={toLocalDateString(today)} accent={accent} />
            )}

            {habit.notes ? (
                <Panel title='Notes'>
                    <Text style={formStyles.text}>{habit.notes}</Text>
                </Panel>
            ) : null}

            <View style={styles.footer}>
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
                    style={styles.footerButton}
                >
                    {habit.archived ? (
                        <ArchiveRestore size={14} color={colors.text} />
                    ) : (
                        <Archive size={14} color={colors.text} />
                    )}
                    <Text style={{ color: colors.text }}>
                        {habit.archived ? 'Unarchive' : 'Archive'}
                    </Text>
                </Pressable>
                <Pressable
                    accessibilityRole='button'
                    disabled={busy}
                    onPress={confirmDelete}
                    style={styles.footerButton}
                >
                    <Trash size={14} color={colors.danger} />
                    <Text style={{ color: colors.danger }}>Delete</Text>
                </Pressable>
            </View>
        </ScrollView>
    );
};

type StatsProps = { kpis: HabitKPIs; today: string; accent: DetailAccent };

const Stats = ({ kpis, today, accent }: StatsProps) => {
    const longestEnd = kpis.longest_streak_end_date;
    const lastDone = kpis.last_completed_date?.slice(0, 10);
    return (
        <View style={styles.stats}>
            <Stat label='Current' value={kpis.current_streak} sub='day streak' />
            <Stat
                label='Longest'
                value={kpis.longest_streak}
                sub={
                    longestEnd
                        ? `days · ${parseLocalDate(longestEnd.slice(0, 10)).toLocaleDateString('en-US', { month: 'short' })}`
                        : 'days'
                }
            />
            <Stat label='Total' value={kpis.total_completions} sub='completions' />
            <Stat
                label='Last done'
                value={lastDone ? shortDate(lastDone) : '—'}
                sub={lastDone ? relativeDay(lastDone, today) : 'never'}
            />
            <RingStat label='30-day' rate={kpis.thirty_day_completion_rate} color={accent.ring} />
            <RingStat label='Overall' rate={kpis.overall_completion_rate} color={accent.ringDim} />
        </View>
    );
};

const Stat = ({ label, value, sub }: { label: string; value: string | number; sub: string }) => (
    <View accessible style={styles.stat}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={styles.statValue}>
            {value}
        </Text>
        <Text style={styles.statSub}>{sub}</Text>
    </View>
);

const RING_SIZE = 42;
const RING_WIDTH = 5.5;
const RING_RADIUS = (RING_SIZE - RING_WIDTH) / 2;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const RingStat = ({ label, rate, color }: { label: string; rate: number; color: string }) => {
    const percent = Math.round(Math.min(Math.max(rate, 0), 1) * 100);
    const circle = {
        cx: RING_SIZE / 2,
        cy: RING_SIZE / 2,
        r: RING_RADIUS,
        strokeWidth: RING_WIDTH,
        fill: 'none'
    };
    return (
        <View accessible accessibilityLabel={`${label}: ${percent}%`} style={styles.stat}>
            <Text style={styles.statLabel}>{label}</Text>
            <View style={styles.ring}>
                <Svg width={RING_SIZE} height={RING_SIZE} style={styles.ringArc}>
                    <Circle {...circle} stroke='rgba(255,255,255,0.08)' />
                    {percent > 0 && (
                        <Circle
                            {...circle}
                            stroke={color}
                            strokeDasharray={[(RING_LENGTH * percent) / 100, RING_LENGTH]}
                        />
                    )}
                </Svg>
                <Text allowFontScaling={false} style={styles.ringText}>
                    {percent}%
                </Text>
            </View>
        </View>
    );
};

type WeekdaysProps = { rates: number[]; weekStartMonday: boolean; accent: DetailAccent };

const Weekdays = ({ rates, weekStartMonday, accent }: WeekdaysProps) => {
    const best = Math.max(...rates, 0);
    return (
        <Panel title='By weekday'>
            <View style={styles.weekdays}>
                {weekdayColumns(weekStartMonday).map((day) => {
                    const rate = rates[day.py] ?? 0;
                    const percent = Math.round(rate * 100);
                    // Days under half of the best weekday are drawn muted.
                    const strong = best > 0 && rate >= best / 2;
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
                                        minHeight: rate > 0 ? 3 : 0,
                                        backgroundColor: strong ? accent.base : accent.soft,
                                        borderTopLeftRadius: 4,
                                        borderTopRightRadius: 4
                                    }}
                                />
                            </View>
                            <Text
                                style={{
                                    color: strong ? habitColors.text : habitColors.textFaint,
                                    fontSize: 12
                                }}
                            >
                                {day.label}
                            </Text>
                        </View>
                    );
                })}
            </View>
        </Panel>
    );
};

type StreaksProps = { streaks: HabitStreak[]; today: string; accent: DetailAccent };

const Streaks = ({ streaks, today, accent }: StreaksProps) => {
    const recent = streaks
        .filter((s) => s.length > 1)
        .slice(-6)
        .reverse();
    const longest = Math.max(...recent.map((s) => s.length));
    return (
        <Panel title='Recent streaks'>
            {recent.length === 0 && <Text style={styles.metaText}>No streaks yet</Text>}
            {recent.map((streak) => {
                const now = streak.end_date === today;
                return (
                    <View key={streak.start_date} accessible style={styles.streak}>
                        <Text style={styles.streakLabel}>
                            {now ? 'now' : shortDate(streak.start_date)}
                        </Text>
                        <View style={styles.streakTrack}>
                            <View
                                style={[
                                    styles.streakBar,
                                    {
                                        width: `${Math.max((streak.length / longest) * 100, 8)}%`,
                                        backgroundColor: now ? accent.bright : accent.base
                                    }
                                ]}
                            >
                                <Text style={styles.streakLength}>{streak.length}</Text>
                            </View>
                        </View>
                    </View>
                );
            })}
        </Panel>
    );
};

const styles = StyleSheet.create({
    content: { padding: 16, gap: 20 },
    edit: {
        borderColor: habitColors.containerBorder,
        borderWidth: 1,
        borderRadius: 9,
        padding: 8
    },
    header: { gap: 6 },
    title: { color: colors.text, fontSize: 20, fontWeight: '700' },
    question: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    questionText: { color: colors.text, fontSize: 14, flexShrink: 1 },
    meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
    metaText: { color: habitColors.text, fontSize: 13, flexShrink: 1 },
    separator: { color: '#3a4a56' },
    swatch: { width: 12, height: 12, borderRadius: 4 },
    stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    stat: {
        flexGrow: 1,
        flexBasis: '30%',
        alignItems: 'center',
        gap: 5,
        backgroundColor: habitColors.container,
        borderColor: habitColors.containerBorder,
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 15
    },
    statLabel: {
        color: habitColors.textDim,
        fontSize: 12,
        letterSpacing: 1.2,
        textTransform: 'uppercase'
    },
    statValue: { color: '#e6eef4', fontSize: 27, fontWeight: '700' },
    statSub: { color: habitColors.textDim, fontSize: 12 },
    ring: { width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center' },
    // Arcs start at three o'clock; this moves the start to twelve.
    ringArc: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
    ringText: { color: '#c6d6e2', fontSize: 11, fontWeight: '600' },
    weekdays: { flexDirection: 'row', gap: 9 },
    weekday: { flex: 1, alignItems: 'center', gap: 7 },
    barTrack: { height: 72, width: 24, justifyContent: 'flex-end' },
    streak: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    streakLabel: { width: 52, color: habitColors.textDim, fontSize: 12 },
    streakTrack: {
        flex: 1,
        height: 22,
        overflow: 'hidden',
        borderRadius: 6,
        backgroundColor: 'rgba(255,255,255,0.04)'
    },
    streakBar: {
        height: '100%',
        alignItems: 'flex-end',
        justifyContent: 'center',
        borderRadius: 6,
        paddingHorizontal: 8
    },
    streakLength: { color: habitColors.onAccent, fontSize: 12, fontWeight: '600' },
    footer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        gap: 8,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.08)',
        paddingTop: 16
    },
    footerButton: {
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        borderWidth: 1,
        borderColor: habitColors.containerBorder,
        borderRadius: 9
    }
});
