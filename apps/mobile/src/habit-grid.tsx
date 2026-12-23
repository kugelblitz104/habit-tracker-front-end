import type { HabitRead } from '@kugelblitz104/habit-tracker-data/api';
import { useHabits } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habits';
import {
    useHabitKpisBatch,
    useHabitTrackersBatch
} from '@kugelblitz104/habit-tracker-data/features/habits/hooks/use-habit-batch-data';
import {
    sortOptions,
    useHabitListSort
} from '@kugelblitz104/habit-tracker-data/features/habits/hooks/use-habit-list-sort';
import {
    buildHabitRowData,
    streakMap,
    type HabitRowData
} from '@kugelblitz104/habit-tracker-data/features/habits/utils/habit-row-data';
import { cycleTrackerOptimistically } from '@kugelblitz104/habit-tracker-data/features/trackers/utils/cycle-tracker';
import { patchHabitTrackersBatch } from '@kugelblitz104/habit-tracker-data/features/trackers/utils/habit-kpi-cache';
import { getDisplayStatusForDate } from '@kugelblitz104/habit-tracker-data/features/trackers/utils/tracker-utils';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { toLocalDateString } from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { DisplayStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Flame } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    SectionList,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from './app-context';
import { OptionSheet } from './option-sheet';
import { ScreenHeader } from './screen-header';
import { colors } from './theme';
import { useToday } from './use-today';
import { useTrackerWrites } from './use-tracker-writes';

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

    const habits = useMemo(() => habitsQuery.data?.habits ?? [], [habitsQuery.data]);
    const rows = useMemo(
        () => buildHabitRowData(habits, trackersBatch.byHabit, kpisBatch.byHabit, today),
        [habits, trackersBatch.byHabit, kpisBatch.byHabit, today]
    );

    const inFlight = useRef(new Set<string>());
    const { trackerCreate, trackerUpdate } = useTrackerWrites();

    const [grouped, setGrouped] = useState(false);
    const [pickingSort, setPickingSort] = useState(false);
    const streaks = useMemo(() => streakMap(rows), [rows]);
    const list = useHabitListSort(habits, streaks, grouped);
    const showArchived = list.selectedFilters.includes('archived');
    const sections = (list.groupedHabits ?? [['', list.sortedHabits] as const])
        .filter(([, data]) => data.length > 0)
        .map(([title, data]) => ({ title, data }));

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
            <View style={styles.actions}>
                <Action
                    label='New'
                    accessibilityLabel='New habit'
                    onPress={() => router.push('/habit/new')}
                />
                <Action
                    label={`${list.selectedSort.label} ${list.sortDirection === 'asc' ? '↑' : '↓'}`}
                    accessibilityLabel={`Sort: ${list.selectedSort.label}, ${list.sortDirection === 'asc' ? 'ascending' : 'descending'}`}
                    onPress={() => setPickingSort(true)}
                />
                <Action label='Group' selected={grouped} onPress={() => setGrouped(!grouped)} />
                <Action
                    label='Archived'
                    selected={showArchived}
                    onPress={() =>
                        list.handleFilterChange({ field: 'archived', label: 'Archived' })
                    }
                />
            </View>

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
                <SectionList
                    sections={sections}
                    keyExtractor={(h) => String(h.id)}
                    stickySectionHeadersEnabled={false}
                    renderSectionHeader={({ section }) =>
                        section.title ? (
                            <Text accessibilityRole='header' style={styles.section}>
                                {section.title}
                            </Text>
                        ) : null
                    }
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
            {pickingSort && (
                <OptionSheet
                    title='Sort by (pick again to reverse)'
                    options={sortOptions.map(({ field, label }) => ({ value: field, label }))}
                    selected={list.selectedSort.field}
                    onSelect={(field) => {
                        const option = sortOptions.find((o) => o.field === field);
                        if (option) list.handleSortChange(option);
                    }}
                    onClose={() => setPickingSort(false)}
                />
            )}
        </SafeAreaView>
    );
};

type ActionProps = {
    label: string;
    accessibilityLabel?: string;
    selected?: boolean;
    onPress: () => void;
};

const Action = ({ label, accessibilityLabel, selected, onPress }: ActionProps) => (
    <Pressable
        accessibilityRole='button'
        accessibilityLabel={accessibilityLabel}
        accessibilityState={selected === undefined ? undefined : { selected }}
        onPress={onPress}
        style={[styles.action, selected && { borderColor: colors.accent }]}
    >
        <Text style={{ color: selected ? colors.accent : colors.text }}>{label}</Text>
    </Pressable>
);

type HabitRowProps = {
    habit: HabitRead;
    row: HabitRowData | undefined;
    dates: Date[];
    onToggle: (habitId: number, date: Date) => void;
};

const HabitRow = ({ habit, row, dates, onToggle }: HabitRowProps) => (
    <View style={styles.row}>
        <Pressable
            accessibilityRole='button'
            accessibilityLabel={`${habit.name}, streak ${row?.streak ?? 0}. Open details`}
            onPress={() => router.push(`/habit/${habit.id}`)}
            style={styles.nameCell}
        >
            <Text style={[styles.name, habit.archived && styles.muted]} numberOfLines={1}>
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
        </Pressable>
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
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
    action: {
        minHeight: 40,
        justifyContent: 'center',
        paddingHorizontal: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface
    },
    section: { color: colors.muted, fontSize: 13, fontWeight: '600', marginTop: 12 },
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
