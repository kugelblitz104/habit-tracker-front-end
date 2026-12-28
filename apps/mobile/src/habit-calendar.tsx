import type { HabitRead, TrackerLite } from '@kugelblitz104/habit-tracker-data/api';
import { weekdayColumns } from '@kugelblitz104/habit-tracker-data/features/habits/utils/weekday-mask';
import {
    getTracker,
    getTrackersLite
} from '@kugelblitz104/habit-tracker-data/features/trackers/api/get-trackers';
import { trackerKeys } from '@kugelblitz104/habit-tracker-data/features/trackers/api/query-keys';
import { cycleTrackerOptimistically } from '@kugelblitz104/habit-tracker-data/features/trackers/utils/cycle-tracker';
import {
    createNewTracker,
    findTrackerByDate,
    getDisplayStatusForDate,
    trackerStatusLabel
} from '@kugelblitz104/habit-tracker-data/features/trackers/utils/tracker-utils';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import {
    parseLocalDate,
    parseServerDate,
    toLocalDateString
} from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { DisplayStatus, TrackerStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
    type TextStyle,
    type ViewStyle
} from 'react-native';
import { formStyles } from './form-ui';
import { habitColors, NotePip, Panel, type DetailAccent } from './habit-ui';
import { colors } from './theme';
import { useTrackerWrites } from './use-tracker-writes';

/** The longest window the API returns; long enough to hold every habit's full history. */
const HISTORY_DAYS = 3660;

const monthStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
const addMonths = (month: Date, n: number) =>
    new Date(month.getFullYear(), month.getMonth() + n, 1);

type HabitCalendarProps = {
    habit: HabitRead;
    today: Date;
    weekStartMonday: boolean;
    accent: DetailAccent;
};

/** Month grid over the habit's full history. Tap a day to change it, hold it to edit its note. */
export const HabitCalendar = ({ habit, today, weekStartMonday, accent }: HabitCalendarProps) => {
    const queryClient = useQueryClient();
    const endDate = toLocalDateString(today);
    const queryKey = [...trackerKeys.lite(habit.id), HISTORY_DAYS, endDate];
    const query = useQuery({
        queryKey,
        queryFn: () => getTrackersLite(habit.id, endDate, HISTORY_DAYS)
    });
    const trackers = query.data?.trackers ?? [];

    const [month, setMonth] = useState(() => monthStart(today));
    const [noteDate, setNoteDate] = useState<Date | null>(null);
    const inFlight = useRef(new Set<string>());
    const { trackerCreate, trackerUpdate } = useTrackerWrites();

    const patch = (update: (trackers: TrackerLite[]) => TrackerLite[]) =>
        queryClient.setQueryData<typeof query.data>(
            queryKey,
            (old) => old && { ...old, trackers: update(old.trackers ?? []) }
        );

    const toggle = (date: Date) =>
        cycleTrackerOptimistically({
            habitId: habit.id,
            date,
            trackers,
            patch,
            inFlight: inFlight.current,
            trackerCreate,
            trackerUpdate
        });

    // Imported habits can have history from before they were created here.
    const firstTracked = trackers.reduce(
        (first, t) => (t.dated && t.dated < first ? t.dated : first),
        toLocalDateString(parseServerDate(habit.created_date))
    );
    const hasPrevious = month > monthStart(parseLocalDate(firstTracked));
    const hasNext = month < monthStart(today);

    const firstWeekday = weekStartMonday ? (month.getDay() + 6) % 7 : month.getDay();
    const monthEnd = addMonths(month, 1);
    const cells: (Date | null)[] = Array.from({ length: firstWeekday }, () => null);
    for (
        let day = month;
        day < monthEnd;
        day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
    )
        cells.push(day);
    while (cells.length % 7 !== 0) cells.push(null);
    const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));

    return (
        <Panel
            title={month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            headerExtra={
                <View style={styles.pagers}>
                    <Pager
                        label='Previous month'
                        glyph='‹'
                        disabled={!hasPrevious}
                        onPress={() => setMonth(addMonths(month, -1))}
                    />
                    <Pager
                        label='Next month'
                        glyph='›'
                        disabled={!hasNext}
                        onPress={() => setMonth(addMonths(month, 1))}
                    />
                </View>
            }
        >
            <View style={styles.week}>
                {weekdayColumns(weekStartMonday).map((day) => (
                    <Text key={day.py} style={styles.weekday}>
                        {day.label}
                    </Text>
                ))}
            </View>
            {query.isLoading ? (
                <ActivityIndicator color={colors.text} />
            ) : query.error ? (
                <Text style={styles.error}>
                    {apiErrorMessage(query.error, 'Could not load history')}
                </Text>
            ) : (
                weeks.map((week, i) => (
                    <View key={i} style={styles.week}>
                        {week.map((date, j) => {
                            if (!date) return <View key={j} style={styles.day} />;
                            const future = date > today;
                            const status = getDisplayStatusForDate(trackers, date, habit);
                            const hasNote = findTrackerByDate(trackers, date)?.has_note;
                            const look = dayLook(
                                status,
                                accent,
                                date.getTime() === today.getTime(),
                                future
                            );
                            return (
                                <Pressable
                                    key={j}
                                    accessibilityRole='button'
                                    accessibilityLabel={`${date.toDateString()}: ${trackerStatusLabel(status)}${hasNote ? ', has a note' : ''}`}
                                    accessibilityActions={[
                                        { name: 'longpress', label: 'Edit note' }
                                    ]}
                                    onAccessibilityAction={() => setNoteDate(date)}
                                    disabled={future}
                                    onPress={() => toggle(date)}
                                    onLongPress={() => setNoteDate(date)}
                                    style={[styles.day, look.box]}
                                >
                                    <Text style={look.text}>{date.getDate()}</Text>
                                    {hasNote && <NotePip color={accent.base} style={styles.pip} />}
                                </Pressable>
                            );
                        })}
                    </View>
                ))
            )}
            <View style={styles.legend}>
                {LEGEND.map(({ label, status }) => (
                    <View key={label} style={styles.legendItem}>
                        <View style={[styles.swatch, dayLook(status, accent).box]} />
                        <Text style={styles.legendText}>{label}</Text>
                    </View>
                ))}
            </View>
            <Text style={styles.hint}>
                Tap any day to set or backdate its status. Long press to add or edit its note.
            </Text>
            {noteDate && (
                <NoteSheet
                    habitId={habit.id}
                    date={noteDate}
                    tracker={findTrackerByDate(trackers, noteDate)}
                    onClose={() => setNoteDate(null)}
                />
            )}
        </Panel>
    );
};

type PagerProps = { label: string; glyph: string; disabled: boolean; onPress: () => void };

const Pager = ({ label, glyph, disabled, onPress }: PagerProps) => (
    <Pressable
        accessibilityRole='button'
        accessibilityLabel={label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        hitSlop={6}
        style={[styles.pager, disabled && styles.pagerDisabled]}
    >
        <Text style={[styles.glyph, disabled && styles.glyphDisabled]}>{glyph}</Text>
    </Pressable>
);

type NoteSheetProps = {
    habitId: number;
    date: Date;
    tracker: TrackerLite | undefined;
    onClose: () => void;
};

/** Reads, edits and saves the note of one habit on one day. */
export const NoteSheet = ({ habitId, date, tracker, onClose }: NoteSheetProps) => {
    const { trackerCreate, trackerUpdate } = useTrackerWrites();
    // The history list only says whether a note exists, so its text is read here. Never cached,
    // so saving cannot start from an old copy.
    const query = useQuery({
        queryKey: ['tracker', tracker?.id],
        queryFn: () => getTracker(tracker!.id),
        enabled: !!tracker?.has_note,
        staleTime: 0,
        gcTime: 0
    });
    const [draft, setDraft] = useState<string | null>(null);
    // A negative id marks a day whose tap has not reached the server yet.
    const ready = !(tracker && tracker.id < 0) && (!tracker?.has_note || query.isSuccess);
    const note = draft ?? query.data?.note ?? '';

    const save = () => {
        const text = note.trim();
        if (tracker) {
            trackerUpdate.mutate({ id: tracker.id, update: { note: text } });
        } else if (text) {
            trackerCreate.mutate({
                ...createNewTracker(habitId, date, TrackerStatus.NOT_COMPLETED),
                note: text
            });
        }
        onClose();
    };

    return (
        <Modal transparent animationType='slide' onRequestClose={onClose}>
            <KeyboardAvoidingView behavior='padding' style={styles.modal}>
                <Pressable accessibilityLabel='Close' style={styles.backdrop} onPress={onClose} />
                <View style={styles.sheet}>
                    <Text style={styles.title}>
                        Note for{' '}
                        {date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </Text>
                    {query.error ? (
                        <Text style={styles.error}>
                            {apiErrorMessage(query.error, 'Could not load the note')}
                        </Text>
                    ) : (
                        <TextInput
                            accessibilityLabel='Note'
                            multiline
                            autoFocus
                            editable={!tracker?.has_note || query.isSuccess}
                            maxLength={1000}
                            style={[formStyles.input, formStyles.notes]}
                            value={note}
                            onChangeText={setDraft}
                        />
                    )}
                    <View style={formStyles.pair}>
                        <Pressable
                            accessibilityRole='button'
                            onPress={onClose}
                            style={formStyles.segment}
                        >
                            <Text style={formStyles.muted}>Cancel</Text>
                        </Pressable>
                        <Pressable
                            accessibilityRole='button'
                            accessibilityState={{ disabled: !ready }}
                            disabled={!ready}
                            onPress={save}
                            style={formStyles.segment}
                        >
                            <Text style={styles.save}>Save note</Text>
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

const LEGEND = [
    { label: 'Completed', status: DisplayStatus.COMPLETED },
    { label: 'Auto-kept', status: DisplayStatus.AUTO_SKIPPED },
    { label: 'Skipped', status: DisplayStatus.SKIPPED },
    { label: 'Missed', status: DisplayStatus.NOT_COMPLETED }
];

type DayLook = { box: ViewStyle; text: TextStyle };

/** The web calendar's cell colours, except that a skipped day is tinted instead of hatched. */
const dayLook = (
    status: DisplayStatus,
    accent: DetailAccent,
    isToday = false,
    isFuture = false
): DayLook => {
    if (isFuture)
        return { box: { backgroundColor: 'rgba(255,255,255,0.02)' }, text: { color: '#454c53' } };
    const look = LOOKS[status] ?? LOOKS[DisplayStatus.NOT_COMPLETED]!;
    const box = {
        ...look.box,
        ...(status === DisplayStatus.COMPLETED && {
            backgroundColor: accent.base,
            borderColor: accent.base
        })
    };
    if (!isToday) return { box, text: look.text };
    const empty = status === DisplayStatus.NOT_COMPLETED;
    return {
        box: {
            ...box,
            borderWidth: 2,
            borderStyle: 'solid',
            borderColor: accent.bright,
            // 1f is 12% opacity.
            ...(empty && { backgroundColor: `${accent.bright}1f` })
        },
        text: empty ? { color: '#d7e6f2', fontWeight: '700' } : look.text
    };
};

const LOOKS: Partial<Record<DisplayStatus, DayLook>> = {
    [DisplayStatus.COMPLETED]: {
        box: { borderWidth: 1 },
        text: { color: habitColors.onAccent, fontWeight: '600' }
    },
    [DisplayStatus.AUTO_SKIPPED]: {
        box: {
            borderWidth: 1,
            borderColor: 'rgba(127,168,201,0.4)',
            backgroundColor: 'rgba(127,168,201,0.16)'
        },
        text: { color: '#9fc3dd' }
    },
    [DisplayStatus.SKIPPED]: {
        box: {
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: 'rgba(120,168,205,0.5)',
            backgroundColor: '#252b33'
        },
        text: { color: habitColors.text }
    },
    [DisplayStatus.NOT_COMPLETED]: {
        box: { borderWidth: 1, borderColor: '#2a3138', backgroundColor: '#191d22' },
        text: { color: '#565c63' }
    }
};

const styles = StyleSheet.create({
    title: { color: colors.text, fontSize: 16, fontWeight: '600' },
    pagers: { flexDirection: 'row', gap: 12 },
    pager: {
        width: 32,
        height: 32,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 6,
        borderWidth: 1,
        borderColor: 'rgba(120,168,205,0.2)'
    },
    pagerDisabled: { borderColor: 'rgba(120,168,205,0.12)' },
    glyph: { color: habitColors.text, fontSize: 20, lineHeight: 24 },
    glyphDisabled: { color: '#4a5966' },
    week: { flexDirection: 'row', gap: 6, marginBottom: -8 },
    weekday: { flex: 1, textAlign: 'center', color: habitColors.textFaint, fontSize: 12 },
    day: {
        flex: 1,
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8
    },
    pip: { top: -4, right: -4 },
    legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    legendText: { color: habitColors.text, fontSize: 12 },
    swatch: { width: 12, height: 12, borderRadius: 3 },
    hint: { color: habitColors.textFaint, fontSize: 12 },
    error: { color: colors.danger },
    modal: { flex: 1 },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
    sheet: {
        backgroundColor: colors.background,
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        padding: 16,
        paddingBottom: 32,
        gap: 12
    },
    save: { color: colors.accent, fontSize: 16, fontWeight: '700' }
});
