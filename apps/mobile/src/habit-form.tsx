import type { HabitRead } from '@kugelblitz104/habit-tracker-data/api';
import { useCreateHabit } from '@kugelblitz104/habit-tracker-data/features/habits/api/create-habits';
import { useUpdateHabit } from '@kugelblitz104/habit-tracker-data/features/habits/api/update-habits';
import {
    EVERY_DAY,
    hasDay,
    toggleDay,
    weekdayColumns
} from '@kugelblitz104/habit-tracker-data/features/habits/utils/weekday-mask';
import {
    habitsKpisBatchKey,
    invalidateHabitTrackers
} from '@kugelblitz104/habit-tracker-data/features/trackers/api/query-keys';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View
} from 'react-native';
import { useApp } from './app-context';
import { DateField } from './date-field';
import { Field, FormScreen, formStyles, Segments, useUnsavedGuard } from './form-ui';
import { colors } from './theme';
import { useHabit } from './use-habit';

const SWATCHES = [
    '#7fa8c9',
    '#60a5fa',
    '#a78bfa',
    '#f472b6',
    '#f87171',
    '#fb923c',
    '#facc15',
    '#4ade80',
    '#2dd4bf',
    '#94a3b8'
];

const PRESETS = [
    { value: 'daily', label: 'Daily', frequency: 1, range: 1 },
    { value: 'weekly', label: 'Weekly', frequency: 1, range: 7 },
    { value: 'monthly', label: 'Monthly', frequency: 1, range: 30 },
    { value: 'custom', label: 'Custom', frequency: 3, range: 7 }
];

const toForm = (habit?: HabitRead) => {
    const frequency = habit?.frequency ?? 1;
    const range = habit?.range ?? 1;
    const preset = PRESETS.find((p) => p.frequency === frequency && p.range === range);
    return {
        name: habit?.name ?? '',
        question: habit?.question ?? '',
        category: habit?.category ?? '',
        color: habit?.color ?? SWATCHES[0]!,
        preset: preset?.value ?? 'custom',
        frequency: String(frequency),
        range: String(range),
        reminder: habit?.reminder ?? true,
        reminder_time: (habit?.reminder_time ?? '').slice(0, 5),
        reminder_days: habit?.reminder_days ?? EVERY_DAY,
        notes: habit?.notes ?? ''
    };
};

type Form = ReturnType<typeof toForm>;

export const NewHabit = () => {
    const { profileId } = useApp();
    const createHabit = useCreateHabit();
    return (
        <HabitForm
            title='New habit'
            saving={createHabit.isPending}
            onSave={(data, onSuccess) => {
                if (profileId == null) return;
                createHabit.mutate(
                    { ...data, profile_id: profileId },
                    {
                        onSuccess,
                        onError: (error) =>
                            Alert.alert(apiErrorMessage(error, 'Failed to add habit'))
                    }
                );
            }}
        />
    );
};

export const EditHabit = ({ habitId }: { habitId: number }) => {
    const queryClient = useQueryClient();
    const query = useHabit(habitId);
    const updateHabit = useUpdateHabit();
    if (!query.data) {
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
    }
    return (
        <HabitForm
            title='Edit habit'
            habit={query.data}
            saving={updateHabit.isPending}
            onSave={(data, onSuccess) =>
                updateHabit.mutate(
                    { habitId, data },
                    {
                        onSuccess: () => {
                            // Streaks and rates depend on the habit's frequency.
                            invalidateHabitTrackers(queryClient, habitId);
                            void queryClient.invalidateQueries({ queryKey: habitsKpisBatchKey });
                            onSuccess();
                        },
                        onError: (error) =>
                            Alert.alert(apiErrorMessage(error, 'Failed to save changes'))
                    }
                )
            }
        />
    );
};

const toPayload = (form: Form) => ({
    name: form.name.trim(),
    question: form.question.trim(),
    category: form.category.trim() || null,
    color: form.color,
    frequency: Number(form.frequency),
    range: Number(form.range),
    reminder: form.reminder,
    reminder_time: form.reminder_time || null,
    reminder_days: form.reminder_days,
    notes: form.notes.trim()
});

type HabitFormProps = {
    title: string;
    habit?: HabitRead;
    saving: boolean;
    onSave: (data: ReturnType<typeof toPayload>, onSuccess: () => void) => void;
};

const HabitForm = ({ title, habit, saving, onSave }: HabitFormProps) => {
    const { profile } = useApp();
    const [edits, setEdits] = useState<Partial<Form>>({});
    const saved = toForm(habit);
    const form = { ...saved, ...edits };
    const set = (values: Partial<Form>) => setEdits((current) => ({ ...current, ...values }));

    const dirty = (Object.keys(form) as (keyof Form)[]).some((key) => form[key] !== saved[key]);
    const leave = useUnsavedGuard(dirty, () => setEdits({}));

    const validColor = /^#[0-9a-f]{6}$/i.test(form.color);
    const frequency = Number(form.frequency);
    const range = Number(form.range);
    const validFrequency =
        Number.isInteger(frequency) &&
        Number.isInteger(range) &&
        frequency >= 1 &&
        range >= frequency;
    const canSave = dirty && !saving && form.name.trim() !== '' && validColor && validFrequency;

    return (
        <FormScreen title={title} canSave={canSave} onSave={() => onSave(toPayload(form), leave)}>
            <Field label='Name'>
                <TextInput
                    accessibilityLabel='Name'
                    style={formStyles.input}
                    placeholder='What will you do?'
                    placeholderTextColor={colors.muted}
                    maxLength={100}
                    autoFocus={!habit}
                    value={form.name}
                    onChangeText={(name) => set({ name })}
                />
            </Field>

            <Field label='Question'>
                <TextInput
                    accessibilityLabel='Question'
                    style={formStyles.input}
                    placeholder='What signifies completion?'
                    placeholderTextColor={colors.muted}
                    maxLength={200}
                    value={form.question}
                    onChangeText={(question) => set({ question })}
                />
            </Field>

            <Field label='Category'>
                <TextInput
                    accessibilityLabel='Category'
                    style={formStyles.input}
                    placeholder='Optional grouping'
                    placeholderTextColor={colors.muted}
                    value={form.category}
                    onChangeText={(category) => set({ category })}
                />
            </Field>

            <Field label='Color'>
                <View style={styles.swatches}>
                    {SWATCHES.map((color) => {
                        const selected = color === form.color.toLowerCase();
                        return (
                            <Pressable
                                key={color}
                                accessibilityRole='radio'
                                accessibilityLabel={`Color ${color}`}
                                accessibilityState={{ checked: selected }}
                                onPress={() => set({ color })}
                                style={[styles.swatchTarget, selected && styles.swatchSelected]}
                            >
                                <View style={[styles.swatch, { backgroundColor: color }]} />
                            </Pressable>
                        );
                    })}
                </View>
                <View style={formStyles.picker}>
                    <View style={[styles.swatch, validColor && { backgroundColor: form.color }]} />
                    <TextInput
                        accessibilityLabel='Color hex code'
                        style={styles.hex}
                        autoCapitalize='none'
                        autoCorrect={false}
                        maxLength={7}
                        value={form.color}
                        onChangeText={(color) => set({ color })}
                    />
                </View>
                {!validColor && <Text style={styles.error}>Use a hex code such as #7fa8c9.</Text>}
            </Field>

            <Field label='Frequency'>
                <Segments
                    options={PRESETS}
                    selected={form.preset}
                    onSelect={(value) => {
                        const preset = PRESETS.find((p) => p.value === value)!;
                        set({
                            preset: value,
                            frequency: String(preset.frequency),
                            range: String(preset.range)
                        });
                    }}
                />
                {form.preset === 'custom' && (
                    <View style={styles.custom}>
                        <TextInput
                            accessibilityLabel='Times'
                            style={[formStyles.input, styles.number]}
                            keyboardType='number-pad'
                            maxLength={3}
                            value={form.frequency}
                            onChangeText={(value) => set({ frequency: value })}
                        />
                        <Text style={formStyles.muted}>time(s) every</Text>
                        <TextInput
                            accessibilityLabel='Days'
                            style={[formStyles.input, styles.number]}
                            keyboardType='number-pad'
                            maxLength={3}
                            value={form.range}
                            onChangeText={(value) => set({ range: value })}
                        />
                        <Text style={formStyles.muted}>days</Text>
                    </View>
                )}
                {!validFrequency && (
                    <Text style={styles.error}>
                        Use whole numbers, with at least as many days as times.
                    </Text>
                )}
            </Field>

            <View style={styles.reminder}>
                <Text style={formStyles.text}>Reminder</Text>
                <Switch
                    accessibilityLabel='Reminder'
                    value={form.reminder}
                    onValueChange={(reminder) => set({ reminder })}
                    trackColor={{ true: colors.accent, false: colors.border }}
                    thumbColor={colors.text}
                />
            </View>
            {form.reminder && (
                <>
                    <DateField
                        label='Reminder time'
                        mode='time'
                        value={form.reminder_time}
                        onChange={(reminder_time) => set({ reminder_time })}
                    />
                    <View style={formStyles.pair}>
                        {weekdayColumns(profile?.week_start_monday ?? true).map((day) => {
                            const on = hasDay(form.reminder_days, day.py);
                            return (
                                <Pressable
                                    key={day.py}
                                    accessibilityRole='checkbox'
                                    accessibilityLabel={`Remind on ${day.name}`}
                                    accessibilityState={{ checked: on }}
                                    onPress={() =>
                                        set({
                                            reminder_days: toggleDay(form.reminder_days, day.py)
                                        })
                                    }
                                    style={[
                                        formStyles.segment,
                                        on && { borderColor: colors.accent }
                                    ]}
                                >
                                    <Text style={{ color: on ? colors.accent : colors.muted }}>
                                        {day.label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                </>
            )}

            <Field label='Notes'>
                <TextInput
                    accessibilityLabel='Notes'
                    multiline
                    maxLength={1000}
                    style={[formStyles.input, formStyles.notes]}
                    value={form.notes}
                    onChangeText={(notes) => set({ notes })}
                />
            </Field>
        </FormScreen>
    );
};

const styles = StyleSheet.create({
    swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
    swatchTarget: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 2,
        borderColor: 'transparent',
        alignItems: 'center',
        justifyContent: 'center'
    },
    swatchSelected: { borderColor: colors.text },
    swatch: { width: 28, height: 28, borderRadius: 14 },
    hex: { flex: 1, color: colors.text, fontSize: 16 },
    custom: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    number: { width: 64, textAlign: 'center' },
    reminder: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    error: { color: colors.danger }
});
