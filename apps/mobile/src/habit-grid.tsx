import type { HabitRead } from '@kugelblitz104/habit-tracker-data/api';
import { useHabits } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habits';
import {
    useHabitKpisBatch,
    useHabitTrackersBatch
} from '@kugelblitz104/habit-tracker-data/features/habits/hooks/use-habit-batch-data';
import {
    filterOptions,
    sortOptions,
    useHabitListSort
} from '@kugelblitz104/habit-tracker-data/features/habits/hooks/use-habit-list-sort';
import { getFrequencyString } from '@kugelblitz104/habit-tracker-data/features/habits/utils/frequency-label';
import {
    buildHabitRowData,
    countHabitsLeft,
    streakMap,
    type HabitRowData
} from '@kugelblitz104/habit-tracker-data/features/habits/utils/habit-row-data';
import { cycleTrackerOptimistically } from '@kugelblitz104/habit-tracker-data/features/trackers/utils/cycle-tracker';
import { patchHabitTrackersBatch } from '@kugelblitz104/habit-tracker-data/features/trackers/utils/habit-kpi-cache';
import {
    findTrackerByDate,
    getDisplayStatusForDate,
    trackerStatusLabel
} from '@kugelblitz104/habit-tracker-data/features/trackers/utils/tracker-utils';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { legibleOnDark } from '@kugelblitz104/habit-tracker-data/lib/color';
import { toLocalDateString } from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { DisplayStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ChevronDown, Flame } from 'lucide-react-native';
import { Fragment, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    useWindowDimensions,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action } from './action';
import { useApp } from './app-context';
import { NoteSheet } from './habit-calendar';
import { habitColors, NotePip, StatusMark } from './habit-ui';
import { OptionSheet } from './option-sheet';
import { ScreenHeader } from './screen-header';
import { colors } from './theme';
import { useToday } from './use-today';
import { useTrackerWrites } from './use-tracker-writes';

/** As on the web, wider screens show more days and give the streak its own column. */
const layoutFor = (width: number) => ({
    days: width >= 1024 ? 11 : width >= 768 ? 8 : 4,
    wide: width >= 768
});
const dayLabel = new Intl.DateTimeFormat('en-US', { month: '2-digit', day: '2-digit' });

export const HabitGrid = () => {
    const queryClient = useQueryClient();
    const today = useToday();
    const endDate = toLocalDateString(today);
    const { days, wide } = layoutFor(useWindowDimensions().width);
    // Newest first.
    const dates = useMemo(
        () =>
            Array.from({ length: days }, (_, i) => {
                const d = new Date(today);
                d.setDate(d.getDate() - i);
                return d;
            }),
        [today, days]
    );

    const { profileId, profilesLoading, profilesError } = useApp();
    const habitsQuery = useHabits({ profileId });
    const trackersBatch = useHabitTrackersBatch({ profileId, days, endDate });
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
    const [note, setNote] = useState<{ habitId: number; date: Date } | null>(null);

    const incompleteOnly = list.selectedFilters.includes('incomplete');
    const isVisible = (habit: HabitRead) => {
        const status = rows.get(habit.id)?.status;
        return !(
            incompleteOnly &&
            (status === DisplayStatus.COMPLETED || status === DisplayStatus.AUTO_SKIPPED)
        );
    };
    const sections = (list.groupedHabits ?? [['', list.sortedHabits] as const])
        .map(([title, data]) => ({ title, data: data.filter(isVisible) }))
        .filter(({ data }) => data.length > 0);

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

    const ready = !loading && !loadError;
    const left = countHabitsLeft(habits, rows);
    const title = !ready
        ? 'Habits'
        : left === 0
          ? 'All habits done'
          : `${left} ${left === 1 ? 'habit' : 'habits'} left`;
    const total = `${habits.length} ${habits.length === 1 ? 'habit' : 'habits'}`;

    return (
        <SafeAreaView edges={['top']} style={styles.container}>
            <ScreenHeader title={title} subtitle={ready ? total : undefined} />
            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}
            >
                <View style={styles.controls}>
                    <Pressable
                        accessibilityRole='button'
                        accessibilityLabel={`Sort: ${list.selectedSort.label}, ${list.sortDirection === 'asc' ? 'ascending' : 'descending'}`}
                        onPress={() => setPickingSort(true)}
                        style={styles.sort}
                    >
                        <Text style={styles.sortText}>
                            {list.selectedSort.label} {list.sortDirection === 'asc' ? '↑' : '↓'}
                        </Text>
                        <ChevronDown size={16} color={colors.muted} />
                    </Pressable>
                    <Action
                        label='New'
                        accessibilityLabel='New habit'
                        onPress={() => router.push('/habit/new')}
                    />
                </View>
                <View style={styles.controls}>
                    {filterOptions.map((option) => (
                        <FilterChip
                            key={option.field}
                            label={option.label}
                            selected={list.selectedFilters.includes(option.field)}
                            onPress={() => list.handleFilterChange(option)}
                        />
                    ))}
                    <FilterChip
                        label='Group by category'
                        selected={grouped}
                        onPress={() => setGrouped(!grouped)}
                    />
                </View>

                {loading ? (
                    <ActivityIndicator color={colors.text} style={{ marginTop: 32 }} />
                ) : sections.length === 0 || loadError ? (
                    <View style={styles.empty}>
                        <Text style={loadError ? styles.error : styles.emptyText}>
                            {loadError
                                ? apiErrorMessage(loadError, 'Could not load habits')
                                : incompleteOnly && list.sortedHabits.length > 0
                                  ? 'Everything done for today! 🎉'
                                  : 'No habits found.'}
                        </Text>
                    </View>
                ) : (
                    <>
                        <View style={styles.table}>
                            <View style={[styles.row, styles.headerRow]}>
                                <Text
                                    style={[
                                        styles.columnLabel,
                                        styles.nameCell,
                                        wide && styles.nameCellWide
                                    ]}
                                >
                                    Habit
                                </Text>
                                {wide && (
                                    <Text style={[styles.columnLabel, styles.streakCell]}>
                                        Streak
                                    </Text>
                                )}
                                {dates.map((date, i) => (
                                    <Text
                                        key={date.toISOString()}
                                        style={[styles.dayLabel, i === 0 && styles.todayLabel]}
                                    >
                                        {dayLabel.format(date)}
                                    </Text>
                                ))}
                            </View>
                            {sections.map((section) => (
                                <Fragment key={section.title}>
                                    {section.title !== '' && (
                                        <Text accessibilityRole='header' style={styles.section}>
                                            {section.title}
                                        </Text>
                                    )}
                                    {section.data.map((habit) => (
                                        <HabitRow
                                            key={habit.id}
                                            habit={habit}
                                            row={rows.get(habit.id)}
                                            dates={dates}
                                            wide={wide}
                                            onToggle={toggle}
                                            onNote={(habitId, date) => setNote({ habitId, date })}
                                        />
                                    ))}
                                </Fragment>
                            ))}
                        </View>
                        <Text style={styles.hint}>Long press a day to add or edit its note</Text>
                    </>
                )}
            </ScrollView>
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
            {note && (
                <NoteSheet
                    habitId={note.habitId}
                    date={note.date}
                    tracker={findTrackerByDate(rows.get(note.habitId)?.trackers ?? [], note.date)}
                    onClose={() => setNote(null)}
                />
            )}
        </SafeAreaView>
    );
};

type FilterChipProps = { label: string; selected: boolean; onPress: () => void };

const FilterChip = ({ label, selected, onPress }: FilterChipProps) => (
    <Pressable
        accessibilityRole='button'
        accessibilityState={{ selected }}
        onPress={onPress}
        style={[styles.chip, selected && styles.chipSelected]}
    >
        <Text style={[styles.chipText, selected && { color: habitColors.label }]}>{label}</Text>
    </Pressable>
);

type HabitRowProps = {
    habit: HabitRead;
    row: HabitRowData | undefined;
    dates: Date[];
    wide: boolean;
    onToggle: (habitId: number, date: Date) => void;
    onNote: (habitId: number, date: Date) => void;
};

const HabitRow = ({ habit, row, dates, wide, onToggle, onNote }: HabitRowProps) => {
    const streak = row?.streak ?? 0;
    return (
        <View style={styles.row}>
            <Pressable
                accessibilityRole='button'
                accessibilityLabel={`${habit.name}, streak ${streak}. Open details`}
                onPress={() => router.push(`/habit/${habit.id}`)}
                style={[styles.nameCell, wide && styles.nameCellWide]}
            >
                <Text style={[styles.name, { color: legibleOnDark(habit.color) }]}>
                    {habit.name}
                </Text>
                <View style={styles.meta}>
                    <Text style={styles.frequency}>
                        {getFrequencyString(habit.frequency, habit.range)}
                    </Text>
                    {!wide && streak > 0 && <Streak streak={streak} />}
                </View>
            </Pressable>
            {wide && (
                <View style={styles.streakCell}>
                    {streak > 0 ? (
                        <Streak streak={streak} />
                    ) : (
                        <Text style={{ color: habitColors.textFaint }}>–</Text>
                    )}
                </View>
            )}
            {dates.map((date) => {
                const trackers = row?.trackers ?? [];
                const status = getDisplayStatusForDate(
                    trackers,
                    date,
                    habit,
                    row?.autoSkippedDates
                );
                const hasNote = findTrackerByDate(trackers, date)?.has_note;
                return (
                    <Pressable
                        key={date.toISOString()}
                        accessibilityRole='button'
                        accessibilityLabel={`${habit.name}, ${date.toDateString()}: ${trackerStatusLabel(status)}${hasNote ? ', has a note' : ''}`}
                        accessibilityActions={[{ name: 'longpress', label: 'Edit note' }]}
                        onAccessibilityAction={() => onNote(habit.id, date)}
                        onPress={() => onToggle(habit.id, date)}
                        onLongPress={() => onNote(habit.id, date)}
                        style={({ pressed }) => [styles.cell, pressed && { opacity: 0.6 }]}
                    >
                        <StatusMark status={status} color={habit.color} />
                        {hasNote && <NotePip color={habit.color} style={styles.pip} />}
                    </Pressable>
                );
            })}
        </View>
    );
};

const Streak = ({ streak }: { streak: number }) => (
    <View style={styles.streak}>
        <Flame size={15} color={colors.accent} fill='rgba(127,168,201,.35)' />
        <Text style={styles.streakText}>{streak}</Text>
    </View>
);

const styles = StyleSheet.create({
    container: { flex: 1, paddingHorizontal: 16 },
    content: { gap: 12, paddingBottom: 24 },
    controls: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    sort: {
        flex: 1,
        minHeight: 44,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        borderRadius: 9,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.09)',
        backgroundColor: 'rgba(255,255,255,0.045)'
    },
    sortText: { color: colors.text, fontSize: 13 },
    chip: {
        flexGrow: 1,
        minHeight: 44,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 12,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)'
    },
    chipSelected: {
        backgroundColor: 'rgba(120,168,205,0.14)',
        borderColor: 'rgba(120,168,205,0.35)'
    },
    chipText: {
        color: colors.muted,
        fontSize: 12,
        letterSpacing: 1,
        textTransform: 'uppercase'
    },
    empty: {
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: habitColors.containerBorder,
        borderRadius: 14,
        paddingHorizontal: 20,
        paddingVertical: 40
    },
    emptyText: { color: habitColors.text, textAlign: 'center' },
    error: { color: colors.danger, textAlign: 'center' },
    table: {
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: habitColors.containerBorder,
        borderRadius: 14,
        backgroundColor: habitColors.container
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: 48,
        borderBottomWidth: 1,
        borderBottomColor: habitColors.rowBorder
    },
    headerRow: { minHeight: 40, borderBottomColor: habitColors.containerBorder },
    columnLabel: {
        color: habitColors.label,
        fontSize: 12,
        fontWeight: '500',
        letterSpacing: 1.4,
        textTransform: 'uppercase'
    },
    nameCell: { width: '46%', paddingLeft: 16, paddingRight: 4, paddingVertical: 8 },
    nameCellWide: { width: '25%' },
    name: { fontSize: 16, fontWeight: '600', lineHeight: 20 },
    meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8 },
    frequency: { color: colors.muted, fontSize: 12 },
    streakCell: { width: 72, alignItems: 'center', textAlign: 'center' },
    streak: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    streakText: { color: colors.accent, fontSize: 13 },
    dayLabel: { flex: 1, textAlign: 'center', color: habitColors.textFaint, fontSize: 12 },
    todayLabel: { color: colors.accent },
    cell: { flex: 1, height: 48, alignItems: 'center', justifyContent: 'center' },
    pip: { top: 6, right: 6 },
    section: {
        color: habitColors.label,
        fontSize: 12,
        letterSpacing: 1.7,
        textTransform: 'uppercase',
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 6,
        borderBottomWidth: 1,
        borderBottomColor: habitColors.rowBorder
    },
    hint: { color: habitColors.textFaint, fontSize: 12 }
});
