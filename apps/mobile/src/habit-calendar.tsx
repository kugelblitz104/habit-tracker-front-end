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
    View
} from 'react-native';
import { formStyles } from './form-ui';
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
    accent: string;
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
        <View style={styles.panel}>
            <View style={styles.header}>
                <Text accessibilityRole='header' style={[styles.title, styles.month]}>
                    {month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </Text>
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
                                    style={[
                                        styles.day,
                                        dayStyle(status, accent),
                                        date.getTime() === today.getTime() && styles.today,
                                        future && styles.future
                                    ]}
                                >
                                    <Text
                                        style={
                                            status === DisplayStatus.COMPLETED
                                                ? styles.completedText
                                                : styles.dayText
                                        }
                                    >
                                        {date.getDate()}
                                    </Text>
                                    {hasNote && <View style={styles.pip} />}
                                </Pressable>
                            );
                        })}
                    </View>
                ))
            )}
            <Text style={styles.hint}>
                Tap a day to mark it done, skipped or missed. Hold it to add a note.
            </Text>
            {noteDate && (
                <NoteSheet
                    date={noteDate}
                    tracker={findTrackerByDate(trackers, noteDate)}
                    onClose={() => setNoteDate(null)}
                    onSave={(note, trackerId) => {
                        setNoteDate(null);
                        if (trackerId != null) {
                            trackerUpdate.mutate({ id: trackerId, update: { note } });
                        } else if (note) {
                            trackerCreate.mutate({
                                ...createNewTracker(
                                    habit.id,
                                    noteDate,
                                    TrackerStatus.NOT_COMPLETED
                                ),
                                note
                            });
                        }
                    }}
                />
            )}
        </View>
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
        style={[styles.pager, disabled && styles.future]}
    >
        <Text style={styles.glyph}>{glyph}</Text>
    </Pressable>
);

type NoteSheetProps = {
    date: Date;
    tracker: TrackerLite | undefined;
    onClose: () => void;
    onSave: (note: string, trackerId: number | undefined) => void;
};

const NoteSheet = ({ date, tracker, onClose, onSave }: NoteSheetProps) => {
    // The history list only says whether a note exists, so its text is read here. Never cached,
    // so saving cannot start from an old copy.
    const query = useQuery({
        queryKey: trackerKeys.detail(tracker?.id),
        queryFn: () => getTracker(tracker!.id),
        enabled: !!tracker?.has_note,
        staleTime: 0,
        gcTime: 0
    });
    const [draft, setDraft] = useState<string | null>(null);
    // A negative id marks a day whose tap has not reached the server yet.
    const ready = !(tracker && tracker.id < 0) && (!tracker?.has_note || query.isSuccess);
    const note = draft ?? query.data?.note ?? '';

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
                            onPress={() => onSave(note.trim(), tracker?.id)}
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

const dayStyle = (status: DisplayStatus, accent: string) => {
    switch (status) {
        case DisplayStatus.COMPLETED:
            return { backgroundColor: accent, borderColor: accent };
        case DisplayStatus.AUTO_SKIPPED:
            return { backgroundColor: colors.border };
        case DisplayStatus.SKIPPED:
            return { borderColor: accent, borderStyle: 'dashed' as const };
        default:
            return { borderColor: colors.border };
    }
};

const styles = StyleSheet.create({
    panel: { backgroundColor: colors.surface, borderRadius: 8, padding: 12, gap: 6 },
    header: { flexDirection: 'row', alignItems: 'center' },
    title: { color: colors.text, fontSize: 16, fontWeight: '600' },
    month: { flex: 1 },
    pager: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    glyph: { color: colors.text, fontSize: 28, lineHeight: 32 },
    week: { flexDirection: 'row', gap: 6 },
    weekday: { flex: 1, textAlign: 'center', color: colors.muted, fontSize: 13 },
    day: {
        flex: 1,
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: 'transparent'
    },
    today: { borderWidth: 2, borderStyle: 'solid', borderColor: colors.text },
    future: { opacity: 0.3 },
    dayText: { color: colors.text },
    completedText: { color: colors.background, fontWeight: '700' },
    pip: {
        position: 'absolute',
        top: 3,
        right: 3,
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: colors.now
    },
    hint: { color: colors.muted, fontSize: 13, marginTop: 4 },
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
