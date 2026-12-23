import type { CountdownRead } from '@kugelblitz104/habit-tracker-data/api';
import { useCreateCountdownCategory } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/create-countdown-category';
import { useCreateCountdown } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/create-countdowns';
import { useDeleteCountdown } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/delete-countdowns';
import { useCountdownCategories } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/get-countdown-categories';
import { useCountdowns } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/get-countdowns';
import { useUpdateCountdown } from '@kugelblitz104/habit-tracker-data/features/countdowns/api/update-countdowns';
import {
    REPEAT_OPTIONS,
    type CountdownRepeat
} from '@kugelblitz104/habit-tracker-data/features/countdowns/utils/countdown';
import { useTask, useTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-tasks';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { Action } from './action';
import { useApp } from './app-context';
import { DateField } from './date-field';
import {
    Dot,
    Field,
    FormScreen,
    formStyles as styles,
    LoadState,
    SwitchRow,
    useUnsavedGuard
} from './form-ui';
import { SWATCHES } from './habit-form';
import { OptionSheet } from './option-sheet';
import { colors } from './theme';

const toForm = (countdown?: CountdownRead) => ({
    title: countdown?.title ?? '',
    target_date: countdown?.target_date ?? '',
    target_time: (countdown?.target_time ?? '').slice(0, 5),
    repeat: (countdown?.repeat ?? 'none') as CountdownRepeat,
    show_occurrence: countdown?.show_occurrence ?? false,
    category_id: countdown?.category_id ?? null,
    task_id: countdown?.task_id ?? null
});

type Form = ReturnType<typeof toForm>;

const toPayload = (form: Form) => ({
    ...form,
    title: form.title.trim(),
    target_time: form.target_time || null
});

type NewCountdownProps = {
    title?: string;
    date?: string;
    /** The id of a group matched in the quick add. */
    category?: string;
    /** A name typed in the quick add that matched no group; offered as a new one. */
    group?: string;
};

export const NewCountdown = ({ title, date, category, group }: NewCountdownProps) => {
    const { profileId } = useApp();
    const createCountdown = useCreateCountdown();
    return (
        <CountdownForm
            heading='New countdown'
            draft={{
                title: title ?? '',
                target_date: date ?? '',
                category_id: category ? Number(category) : null
            }}
            groupName={group}
            busy={createCountdown.isPending}
            onSave={(data, onSuccess) => {
                if (profileId == null) return;
                createCountdown.mutate(
                    { ...data, profile_id: profileId },
                    {
                        onSuccess,
                        onError: (error) =>
                            Alert.alert(apiErrorMessage(error, 'Failed to add countdown'))
                    }
                );
            }}
        />
    );
};

export const EditCountdown = ({ countdownId }: { countdownId: number }) => {
    const { profileId } = useApp();
    const live = useCountdowns({ profileId });
    const archived = useCountdowns({ profileId, archived: true });
    const updateCountdown = useUpdateCountdown();
    const deleteCountdown = useDeleteCountdown();

    const countdown = [...(live.data?.countdowns ?? []), ...(archived.data?.countdowns ?? [])].find(
        (c) => c.id === countdownId
    );
    if (!countdown) {
        const missing = live.isSuccess && archived.isSuccess && !live.isFetching;
        return (
            <LoadState
                error={live.error ?? archived.error ?? (missing && new Error('Not found'))}
                fallback='Could not load this countdown'
            />
        );
    }

    const busy = updateCountdown.isPending || deleteCountdown.isPending;
    const isArchived = countdown.archived_date != null;
    const update = (
        data: Parameters<typeof updateCountdown.mutate>[0]['data'],
        onSuccess?: () => void
    ) =>
        updateCountdown.mutate(
            { countdownId, data },
            {
                onSuccess,
                onError: (error) =>
                    Alert.alert(apiErrorMessage(error, 'Failed to update countdown'))
            }
        );

    return (
        <CountdownForm
            heading='Countdown'
            countdown={countdown}
            busy={busy}
            onSave={update}
            footer={(leave) => (
                <View style={styles.pair}>
                    <Pressable
                        accessibilityRole='button'
                        disabled={busy}
                        onPress={() => update({ archived: !isArchived })}
                        style={styles.segment}
                    >
                        <Text style={styles.text}>{isArchived ? 'Restore' : 'Archive'}</Text>
                    </Pressable>
                    <Pressable
                        accessibilityRole='button'
                        disabled={busy}
                        onPress={() =>
                            Alert.alert(`Delete “${countdown.title}”?`, 'This cannot be undone.', [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                    text: 'Delete',
                                    style: 'destructive',
                                    onPress: () =>
                                        deleteCountdown.mutate(countdownId, {
                                            onSuccess: leave,
                                            onError: (error) =>
                                                Alert.alert(
                                                    apiErrorMessage(
                                                        error,
                                                        'Failed to delete countdown'
                                                    )
                                                )
                                        })
                                }
                            ])
                        }
                        style={styles.segment}
                    >
                        <Text style={styles.error}>Delete</Text>
                    </Pressable>
                </View>
            )}
        />
    );
};

type CountdownFormProps = {
    heading: string;
    countdown?: CountdownRead;
    draft?: Partial<Form>;
    groupName?: string;
    busy: boolean;
    onSave: (data: ReturnType<typeof toPayload>, onSuccess: () => void) => void;
    footer?: (leave: () => void) => ReactNode;
};

const CountdownForm = ({
    heading,
    countdown,
    draft,
    groupName,
    busy,
    onSave,
    footer
}: CountdownFormProps) => {
    const { profileId } = useApp();
    const [edits, setEdits] = useState<Partial<Form>>(draft ?? {});
    const [newGroup, setNewGroup] = useState<string | null>(groupName ?? null);
    const [picking, setPicking] = useState<'repeat' | 'group' | 'task' | null>(null);
    const saved = toForm(countdown);
    const form = { ...saved, ...edits };
    const set = (values: Partial<Form>) => setEdits((current) => ({ ...current, ...values }));

    const dirty = (Object.keys(form) as (keyof Form)[]).some((key) => form[key] !== saved[key]);
    const leave = useUnsavedGuard(dirty, () => setEdits({}));
    const canSave = dirty && !busy && form.title.trim() !== '' && form.target_date !== '';

    const groups = useCountdownCategories({ profileId }).data?.categories ?? [];
    const group = groups.find((g) => g.id === form.category_id);
    const createGroup = useCreateCountdownCategory();
    const addGroup = () => {
        const name = newGroup?.trim();
        if (!name || profileId == null) return;
        const existing = groups.find((g) => g.name.toLowerCase() === name.toLowerCase());
        const choose = (category_id: number) => {
            set({ category_id });
            setNewGroup(null);
        };
        if (existing) return choose(existing.id);
        createGroup.mutate(
            {
                profile_id: profileId,
                name,
                color: SWATCHES[groups.length % SWATCHES.length]
            },
            {
                onSuccess: (created) => choose(created.id),
                onError: (error) => Alert.alert(apiErrorMessage(error, 'Failed to create group'))
            }
        );
    };

    const openTasks = useTasks({ profileId }).data?.tasks ?? [];
    // The linked task may be closed, so it is read on its own.
    const linkedTask = useTask({ taskId: form.task_id }).data;

    return (
        <FormScreen title={heading} canSave={canSave} onSave={() => onSave(toPayload(form), leave)}>
            <TextInput
                accessibilityLabel='Title'
                style={[styles.input, styles.titleInput]}
                placeholder='What are you counting down to?'
                placeholderTextColor={colors.muted}
                autoFocus={!countdown && !form.title}
                value={form.title}
                onChangeText={(title) => set({ title })}
            />

            <Field label='When'>
                <View style={styles.pair}>
                    <DateField
                        label='Date'
                        mode='date'
                        required
                        value={form.target_date}
                        onChange={(target_date) => set({ target_date })}
                    />
                    <DateField
                        label='Time'
                        mode='time'
                        value={form.target_time}
                        onChange={(target_time) => set({ target_time })}
                    />
                </View>
            </Field>

            <Field label='Repeat'>
                <Pressable
                    accessibilityRole='button'
                    accessibilityHint='Changes how often it repeats'
                    onPress={() => setPicking('repeat')}
                    style={styles.picker}
                >
                    <Text style={styles.text}>
                        {REPEAT_OPTIONS.find((o) => o.value === form.repeat)?.label}
                    </Text>
                </Pressable>
            </Field>
            {form.repeat !== 'none' && (
                <SwitchRow
                    label='Count occurrences (such as 26th)'
                    value={form.show_occurrence}
                    onChange={(show_occurrence) => set({ show_occurrence })}
                />
            )}

            <Field label='Group'>
                {newGroup === null ? (
                    <Pressable
                        accessibilityRole='button'
                        accessibilityLabel={`Group: ${group?.name ?? 'none'}. Change group`}
                        onPress={() => setPicking('group')}
                        style={styles.picker}
                    >
                        {group?.color && <Dot color={group.color} />}
                        <Text style={group ? styles.text : styles.muted}>
                            {group?.name ?? 'No group'}
                        </Text>
                    </Pressable>
                ) : (
                    <>
                        <TextInput
                            accessibilityLabel='New group name'
                            style={styles.input}
                            placeholder='New group name'
                            placeholderTextColor={colors.muted}
                            value={newGroup}
                            onChangeText={setNewGroup}
                        />
                        <View style={styles.pair}>
                            <Action
                                label='Create group'
                                disabled={!newGroup.trim() || createGroup.isPending}
                                onPress={addGroup}
                            />
                            <Action label='Cancel' onPress={() => setNewGroup(null)} />
                        </View>
                    </>
                )}
            </Field>

            <Field label='Linked task'>
                <Pressable
                    accessibilityRole='button'
                    accessibilityLabel={`Linked task: ${linkedTask?.title ?? 'none'}. Change task`}
                    onPress={() => setPicking('task')}
                    style={styles.picker}
                >
                    <Text style={form.task_id ? styles.text : styles.muted} numberOfLines={1}>
                        {form.task_id ? (linkedTask?.title ?? 'Loading…') : 'No task'}
                    </Text>
                </Pressable>
                {form.task_id != null && form.task_id === saved.task_id && (
                    <View style={styles.pair}>
                        <Action
                            label='Open task'
                            onPress={() => router.push(`/task/${form.task_id}`)}
                        />
                    </View>
                )}
            </Field>

            {footer?.(leave)}

            {picking === 'repeat' && (
                <OptionSheet
                    title='Repeat'
                    options={REPEAT_OPTIONS}
                    selected={form.repeat}
                    onSelect={(repeat) => set({ repeat })}
                    onClose={() => setPicking(null)}
                />
            )}
            {picking === 'group' && (
                <OptionSheet<number | string | null>
                    title='Group'
                    options={[
                        { value: null, label: 'No group' },
                        ...groups.map((g) => ({
                            value: g.id,
                            label: g.name,
                            icon: g.color ? <Dot color={g.color} /> : undefined
                        })),
                        { value: 'new', label: 'New group…' }
                    ]}
                    selected={form.category_id}
                    onSelect={(value) =>
                        typeof value === 'string' ? setNewGroup('') : set({ category_id: value })
                    }
                    onClose={() => setPicking(null)}
                />
            )}
            {picking === 'task' && (
                <OptionSheet
                    title='Linked task'
                    options={[
                        { value: null, label: 'No task' },
                        ...openTasks.map((t) => ({ value: t.id, label: t.title }))
                    ]}
                    selected={form.task_id}
                    onSelect={(task_id) => set({ task_id })}
                    onClose={() => setPicking(null)}
                />
            )}
        </FormScreen>
    );
};
