import { useJournalEntries } from '@kugelblitz104/habit-tracker-data/features/journal/api/get-journal-entries';
import {
    DAY_QUALITY_WORDS,
    type DayQualityKey
} from '@kugelblitz104/habit-tracker-data/features/journal/utils/day-quality';
import { firstUnwrittenDay } from '@kugelblitz104/habit-tracker-data/features/journal/utils/first-unwritten-day';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import {
    parseLocalDate,
    relativeDayLabel,
    shiftDay,
    toLocalDateString
} from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
    KeyboardAvoidingView,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Action } from './action';
import { useApp } from './app-context';
import { DateField } from './date-field';
import { formStyles } from './form-ui';
import { JournalDayRecord } from './journal-day-record';
import { ScreenHeader } from './screen-header';
import { colors } from './theme';
import { useJournalDay } from './use-journal-day';
import { useToday } from './use-today';

/** How far back the catch-up button looks for the last written day. */
const CATCH_UP_DAYS = 60;

const QUALITY_COLORS: Record<DayQualityKey, string> = {
    positive: colors.soon,
    neutral: colors.accent,
    negative: colors.danger
};

export const Journal = () => {
    const queryClient = useQueryClient();
    const { profile, profileId } = useApp();
    const todayDate = useToday();
    const today = toLocalDateString(todayDate);
    // Null follows today, so the screen rolls over at midnight.
    const [chosenDay, setChosenDay] = useState<string | null>(null);
    const date = chosenDay ?? today;
    const goTo = (day: string) => setChosenDay(day >= today ? null : day);

    const { entry, ready, error, status, dirty, edit, save, setQuality } = useJournalDay(
        profileId,
        date
    );
    const recent = useJournalEntries({
        profileId,
        fromDate: shiftDay(today, -(CATCH_UP_DAYS - 1)),
        toDate: today
    });
    const catchUpDay = firstUnwrittenDay(recent.data?.entries ?? [], today);

    return (
        <SafeAreaView edges={['top']} style={styles.container}>
            <ScreenHeader title='Journal' />
            <KeyboardAvoidingView behavior='padding' style={{ flex: 1 }}>
                <ScrollView
                    keyboardShouldPersistTaps='handled'
                    contentContainerStyle={styles.content}
                    refreshControl={
                        <RefreshControl
                            refreshing={false}
                            onRefresh={() => void queryClient.invalidateQueries()}
                        />
                    }
                >
                    <View style={styles.days}>
                        <Action
                            label='‹'
                            accessibilityLabel='Previous day'
                            onPress={() => goTo(shiftDay(date, -1))}
                        />
                        <DateField
                            label='Day'
                            mode='date'
                            required
                            maximumDate={todayDate}
                            value={date}
                            onChange={goTo}
                        />
                        <Action
                            label='›'
                            accessibilityLabel='Next day'
                            disabled={date === today}
                            onPress={() => goTo(shiftDay(date, 1))}
                        />
                    </View>
                    <View style={styles.days}>
                        <View style={{ flex: 1 }}>
                            <Text accessibilityRole='header' style={styles.heading}>
                                {relativeDayLabel(date, today)}
                            </Text>
                            <Text style={styles.muted}>
                                {parseLocalDate(date).toLocaleDateString('en-US', {
                                    weekday: 'long'
                                })}
                            </Text>
                        </View>
                        {date !== today && <Action label='Today' onPress={() => goTo(today)} />}
                        {catchUpDay && catchUpDay !== date && (
                            <Action
                                label='Catch up'
                                accessibilityLabel='Go to the first unwritten day'
                                onPress={() => goTo(catchUpDay)}
                            />
                        )}
                    </View>

                    {error && (
                        <Text style={styles.error}>
                            {apiErrorMessage(error, 'Could not load this entry')}
                        </Text>
                    )}

                    <Prompt
                        prompt={profile?.journal_prompt?.trim() || 'How did today go?'}
                        value={entry.body ?? ''}
                        onChange={(body) => edit({ body })}
                        onBlur={save}
                        editable={ready}
                        minHeight={160}
                    />
                    {profile?.journal_gratitude_enabled !== false && (
                        <Prompt
                            prompt='Something you’re grateful for?'
                            value={entry.gratitude ?? ''}
                            onChange={(gratitude) => edit({ gratitude })}
                            onBlur={save}
                            editable={ready}
                            minHeight={72}
                        />
                    )}
                    <View style={styles.saveRow}>
                        <Text accessibilityLiveRegion='polite' style={styles.muted}>
                            {status}
                        </Text>
                        <Action label='Save' disabled={!dirty} onPress={save} />
                    </View>

                    <Text accessibilityRole='header' style={styles.prompt}>
                        Day quality
                    </Text>
                    {DAY_QUALITY_WORDS.map(({ key, qualities }) => (
                        <View key={key} style={styles.words}>
                            {qualities.map((word) => {
                                const selected = entry.day_quality === word;
                                const color = QUALITY_COLORS[key];
                                return (
                                    <Pressable
                                        key={word}
                                        accessibilityRole='radio'
                                        accessibilityState={{ checked: selected }}
                                        accessibilityHint={
                                            selected ? 'Clears the day quality' : undefined
                                        }
                                        disabled={!ready}
                                        onPress={() => setQuality(selected ? null : word)}
                                        style={[styles.word, selected && { borderColor: color }]}
                                    >
                                        <Text style={{ color: selected ? color : colors.muted }}>
                                            {word}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    ))}

                    <JournalDayRecord profileId={profileId} date={date} />
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
};

type PromptProps = {
    prompt: string;
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    editable: boolean;
    minHeight: number;
};

const Prompt = ({ prompt, value, onChange, onBlur, editable, minHeight }: PromptProps) => (
    <View style={{ gap: 8 }}>
        <Text style={styles.prompt}>{prompt}</Text>
        <TextInput
            accessibilityLabel={prompt}
            multiline
            scrollEnabled={false}
            style={[formStyles.input, formStyles.notes, { minHeight }]}
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            editable={editable}
        />
    </View>
);

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },
    content: { paddingBottom: 32, gap: 16 },
    days: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    heading: { color: colors.text, fontSize: 20, fontWeight: '700' },
    prompt: { color: colors.text, fontSize: 16, fontWeight: '600' },
    saveRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    words: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    word: {
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: 14,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface
    },
    muted: { color: colors.muted },
    error: { color: colors.danger }
});
