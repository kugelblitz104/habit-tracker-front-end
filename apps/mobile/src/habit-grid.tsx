import type { HabitRead } from '@kugelblitz104/habit-tracker-data/api';
import { getHabitKpis } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habit-kpis';
import { useHabits } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habits';
import {
    useHabitKpisBatch,
    useHabitTrackersBatch
} from '@kugelblitz104/habit-tracker-data/features/habits/hooks/use-habit-batch-data';
import {
    buildHabitRowData,
    type HabitRowData
} from '@kugelblitz104/habit-tracker-data/features/habits/utils/habit-row-data';
import { invalidateHabitTrackers } from '@kugelblitz104/habit-tracker-data/features/trackers/api/query-keys';
import { useTrackerMutations } from '@kugelblitz104/habit-tracker-data/features/trackers/hooks/use-tracker-mutations';
import { cycleTrackerOptimistically } from '@kugelblitz104/habit-tracker-data/features/trackers/utils/cycle-tracker';
import {
    patchHabitTrackersBatch,
    reconcileHabitKpis
} from '@kugelblitz104/habit-tracker-data/features/trackers/utils/habit-kpi-cache';
import { getDisplayStatusForDate } from '@kugelblitz104/habit-tracker-data/features/trackers/utils/tracker-utils';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { toLocalDateString } from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { DisplayStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { useQueryClient } from '@tanstack/react-query';
import { Flame } from 'lucide-react-native';
import { useMemo, useRef } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from './app-context';
import { ScreenHeader } from './screen-header';
import { colors } from './theme';
import { useToday } from './use-today';

const DAYS = 7;
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'narrow' });

export const HabitGrid = () => {
    const queryClient = useQueryClient();
    const today = useToday();
    const endDate = toLocalDateString(today);
    const dates = useMemo(
        () =>
            Array.from({ length: DAYS }, (_, i) => {
                const d = new Date(today);
                d.setDate(d.getDate() - (DAYS - 1 - i));
                return d;
            }),
        [today]
    );

    const { profileId, profilesLoading, profilesError } = useApp();
    const habitsQuery = useHabits({ profileId });
    const trackersBatch = useHabitTrackersBatch({ profileId, days: DAYS, endDate });
    const kpisBatch = useHabitKpisBatch({ profileId });

    const habits = useMemo(
        () => (habitsQuery.data?.habits ?? []).filter((h) => !h.archived),
        [habitsQuery.data]
    );
    const rows = useMemo(
        () => buildHabitRowData(habits, trackersBatch.byHabit, kpisBatch.byHabit, today),
        [habits, trackersBatch.byHabit, kpisBatch.byHabit, today]
    );

    const inFlight = useRef(new Set<string>());
    const { trackerCreate, trackerUpdate } = useTrackerMutations({
        onSuccess: (data) => {
            invalidateHabitTrackers(queryClient, data.habit_id);
            void reconcileHabitKpis(queryClient, data.habit_id, getHabitKpis);
        },
        onError: () => Alert.alert('Failed to update habit. Please try again.')
    });

    const toggle = (habitId: number, date: Date) => {
        const row = rows.get(habitId);
        if (!row) return;
        cycleTrackerOptimistically({
            habitId,
            date,
            trackers: row.trackers,
            patch: (update) => patchHabitTrackersBatch(queryClient, habitId, update),
            inFlight: inFlight.current,
            trackerCreate,
            trackerUpdate
        });
    };

    const loading = profilesLoading || habitsQuery.isLoading || trackersBatch.isLoading;
    const loadError = profilesError ?? habitsQuery.error ?? trackersBatch.error;
    const refresh = () => queryClient.invalidateQueries();

    return (
        <SafeAreaView edges={['top']} style={styles.container}>
            <ScreenHeader title='Habits' />

            <View style={styles.row}>
                <View style={styles.nameCell} />
                {dates.map((d) => (
                    <Text key={d.toISOString()} style={[styles.cell, styles.dayLabel]}>
                        {weekday.format(d)}
                    </Text>
                ))}
            </View>

            {loading ? (
                <ActivityIndicator color={colors.text} style={{ marginTop: 32 }} />
            ) : (
                <FlatList
                    data={habits}
                    keyExtractor={(h) => String(h.id)}
                    refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
                    ListEmptyComponent={
                        <Text style={loadError ? styles.error : styles.muted}>
                            {loadError
                                ? apiErrorMessage(loadError, 'Could not load habits')
                                : 'No habits found.'}
                        </Text>
                    }
                    renderItem={({ item }) => (
                        <HabitRow
                            habit={item}
                            row={rows.get(item.id)}
                            dates={dates}
                            onToggle={toggle}
                        />
                    )}
                />
            )}
        </SafeAreaView>
    );
};

type HabitRowProps = {
    habit: HabitRead;
    row: HabitRowData | undefined;
    dates: Date[];
    onToggle: (habitId: number, date: Date) => void;
};

const HabitRow = ({ habit, row, dates, onToggle }: HabitRowProps) => (
    <View style={styles.row}>
        <View style={styles.nameCell}>
            <Text style={styles.name} numberOfLines={1}>
                {habit.name}
            </Text>
            {row && row.streak > 0 ? (
                <View style={styles.streak}>
                    <Flame size={15} color={colors.accent} fill='rgba(127,168,201,.35)' />
                    <Text style={styles.streakText}>{row.streak}</Text>
                </View>
            ) : (
                <Text style={styles.muted}>–</Text>
            )}
        </View>
        {dates.map((date) => {
            const status = getDisplayStatusForDate(
                row?.trackers ?? [],
                date,
                habit,
                row?.autoSkippedDates
            );
            return (
                <Pressable
                    key={date.toISOString()}
                    accessibilityRole='checkbox'
                    accessibilityLabel={`${habit.name}, ${date.toDateString()}: ${status}`}
                    onPress={() => onToggle(habit.id, date)}
                    style={[styles.cell, cellStyle(status, habit.color)]}
                >
                    {status === DisplayStatus.SKIPPED && <Text style={styles.muted}>»</Text>}
                </Pressable>
            );
        })}
    </View>
);

const cellStyle = (status: DisplayStatus, color: string) => {
    switch (status) {
        case DisplayStatus.COMPLETED:
            return { backgroundColor: color, borderColor: color };
        case DisplayStatus.AUTO_SKIPPED:
            return { backgroundColor: colors.surface, borderColor: colors.surface };
        default:
            return null;
    }
};

const styles = StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 16 },
    muted: { color: colors.muted },
    error: { color: colors.danger },
    row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
    nameCell: { flex: 1, minWidth: 0 },
    streak: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    streakText: { color: colors.accent },
    name: { color: colors.text, fontSize: 16 },
    dayLabel: { color: colors.muted, textAlign: 'center', borderWidth: 0 },
    cell: {
        width: 32,
        height: 32,
        borderRadius: 6,
        borderWidth: 1.5,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center'
    }
});
