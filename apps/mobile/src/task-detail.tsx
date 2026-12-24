import type { TaskRead, TaskUpdate } from '@kugelblitz104/habit-tracker-data/api';
import { useProjects } from '@kugelblitz104/habit-tracker-data/features/projects/api/get-projects';
import { useDeleteTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/delete-tasks';
import { useTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-tasks';
import { useUpdateTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/update-tasks';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { router, Stack, usePreventRemove } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DateField } from './date-field';
import { OptionSheet } from './option-sheet';
import { Subtasks } from './subtasks';
import { PRIORITIES, StatusGlyph, statusMeta } from './task-meta';
import { colors } from './theme';
import { useTaskStatus } from './use-task-status';

export const TaskDetail = ({ taskId }: { taskId: number }) => {
    const query = useTask({ taskId });
    if (query.data) return <TaskForm key={taskId} task={query.data} />;
    return (
        <View style={styles.placeholder}>
            {query.error ? (
                <Text style={styles.error}>
                    {apiErrorMessage(query.error, 'Could not load this task')}
                </Text>
            ) : (
                <ActivityIndicator color={colors.text} />
            )}
        </View>
    );
};

const toForm = (task: TaskRead) => ({
    title: task.title,
    notes: task.notes ?? '',
    priority: task.priority ?? 0,
    project_id: task.project_id ?? null,
    due_date: task.due_date ?? '',
    due_time: task.due_time ?? '',
    scheduled_date: task.scheduled_date ?? '',
    scheduled_time: task.scheduled_time ?? '',
    block_reason: task.block_reason ?? ''
});

type Form = ReturnType<typeof toForm>;

/** Only the fields that changed. Empty text becomes null, which is how the API stores "not set". */
const buildPatch = (saved: Form, form: Form): TaskUpdate =>
    Object.fromEntries(
        (Object.keys(form) as (keyof Form)[])
            .map((key) => {
                const value = form[key];
                return [key, typeof value === 'string' ? value.trim() : value] as const;
            })
            .filter(([key, value]) => value !== saved[key])
            .map(([key, value]) => [key, value === '' ? null : value])
    );

const TaskForm = ({ task }: { task: TaskRead }) => {
    const insets = useSafeAreaInsets();
    const [edits, setEdits] = useState<Partial<Form>>({});
    const [pickingProject, setPickingProject] = useState(false);
    const projectsQuery = useProjects({ profileId: task.profile_id, includeArchived: true });
    const updateTask = useUpdateTask();
    const deleteTask = useDeleteTask();
    const { pickStatus, statusUi } = useTaskStatus();

    const saved = toForm(task);
    const form = { ...saved, ...edits };
    const status = task.status ?? TaskStatus.OPEN;
    const projects = projectsQuery.data?.projects ?? [];
    const project = projects.find((p) => p.id === form.project_id);
    const patch = buildPatch(saved, form);
    const dirty = Object.keys(patch).length > 0;
    const busy = updateTask.isPending || deleteTask.isPending;
    const canSave = dirty && form.title.trim() !== '' && !busy;

    const allowLeaving = usePreventRemove(dirty, ({ repeat }) =>
        Alert.alert('Discard changes?', 'This task has unsaved changes.', [
            { text: 'Keep editing', style: 'cancel' },
            {
                text: 'Discard',
                style: 'destructive',
                onPress: () => {
                    setEdits({});
                    repeat();
                }
            }
        ])
    );
    const leave = () => {
        allowLeaving();
        router.back();
    };

    const set = <K extends keyof Form>(key: K, value: Form[K]) =>
        setEdits((current) => ({ ...current, [key]: value }));

    const save = () =>
        updateTask.mutate(
            { taskId: task.id, data: patch },
            {
                onSuccess: leave,
                onError: (error) => Alert.alert(apiErrorMessage(error, 'Failed to save changes'))
            }
        );

    const confirmDelete = () =>
        Alert.alert('Delete this task?', 'This cannot be undone.', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () =>
                    deleteTask.mutate(task.id, {
                        onSuccess: leave,
                        onError: (error) =>
                            Alert.alert(apiErrorMessage(error, 'Failed to delete task'))
                    })
            }
        ]);

    return (
        <KeyboardAvoidingView
            behavior='padding'
            keyboardVerticalOffset={insets.top + 56}
            style={styles.root}
        >
            <Stack.Screen
                options={{
                    title: task.parent_id == null ? 'Task' : 'Subtask',
                    headerRight: () => (
                        <Pressable
                            accessibilityRole='button'
                            accessibilityState={{ disabled: !canSave }}
                            disabled={!canSave}
                            onPress={save}
                            hitSlop={12}
                        >
                            <Text style={[styles.save, !canSave && styles.disabled]}>Save</Text>
                        </Pressable>
                    )
                }}
            />
            <ScrollView
                keyboardShouldPersistTaps='handled'
                contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
            >
                <TextInput
                    accessibilityLabel='Title'
                    multiline
                    submitBehavior='blurAndSubmit'
                    style={[styles.input, styles.titleInput]}
                    value={form.title}
                    onChangeText={(value) => set('title', value)}
                />

                <Field label='Status'>
                    <Pressable
                        accessibilityRole='button'
                        accessibilityLabel={`Status: ${statusMeta(status).label}. Change status`}
                        onPress={() => pickStatus(task)}
                        style={styles.picker}
                    >
                        <StatusGlyph status={status} />
                        <Text style={styles.text}>{statusMeta(status).label}</Text>
                    </Pressable>
                </Field>

                {status === TaskStatus.BLOCKED && (
                    <Field label='Block reason'>
                        <TextInput
                            accessibilityLabel='Block reason'
                            style={styles.input}
                            placeholder='What is this blocked on?'
                            placeholderTextColor={colors.muted}
                            value={form.block_reason}
                            onChangeText={(value) => set('block_reason', value)}
                        />
                    </Field>
                )}

                {status === TaskStatus.SCHEDULED && (
                    <Field label='Scheduled'>
                        <View style={styles.pair}>
                            <DateField
                                label='Scheduled date'
                                mode='date'
                                value={form.scheduled_date}
                                onChange={(value) => set('scheduled_date', value)}
                            />
                            <DateField
                                label='Time'
                                mode='time'
                                value={form.scheduled_time}
                                onChange={(value) => set('scheduled_time', value)}
                            />
                        </View>
                    </Field>
                )}

                <Field label='Due'>
                    <View style={styles.pair}>
                        <DateField
                            label='Due date'
                            mode='date'
                            value={form.due_date}
                            onChange={(value) => set('due_date', value)}
                        />
                        <DateField
                            label='Time'
                            mode='time'
                            value={form.due_time}
                            onChange={(value) => set('due_time', value)}
                        />
                    </View>
                </Field>

                <Field label='Priority'>
                    <View style={styles.pair}>
                        {PRIORITIES.map(({ label, color }, value) => (
                            <Pressable
                                key={label}
                                accessibilityRole='radio'
                                accessibilityState={{ checked: form.priority === value }}
                                onPress={() => set('priority', value)}
                                style={[
                                    styles.priority,
                                    form.priority === value && { borderColor: color }
                                ]}
                            >
                                <Text
                                    style={{
                                        color: form.priority === value ? color : colors.muted
                                    }}
                                >
                                    {label}
                                </Text>
                            </Pressable>
                        ))}
                    </View>
                </Field>

                <Field label='Project'>
                    <Pressable
                        accessibilityRole='button'
                        accessibilityLabel={`Project: ${project?.name ?? 'none'}. Change project`}
                        onPress={() => setPickingProject(true)}
                        style={styles.picker}
                    >
                        {project && <Dot color={project.color} />}
                        <Text style={project ? styles.text : styles.muted}>
                            {project?.name ?? 'No project'}
                        </Text>
                    </Pressable>
                </Field>

                <Field label='Notes'>
                    <TextInput
                        accessibilityLabel='Notes'
                        multiline
                        style={[styles.input, styles.notes]}
                        value={form.notes}
                        onChangeText={(value) => set('notes', value)}
                    />
                </Field>

                {task.parent_id == null && <Subtasks parent={task} />}

                <Pressable
                    accessibilityRole='button'
                    disabled={busy}
                    onPress={confirmDelete}
                    style={styles.delete}
                >
                    <Text style={styles.error}>Delete task</Text>
                </Pressable>
            </ScrollView>

            {pickingProject && (
                <OptionSheet
                    title='Project'
                    options={[
                        { value: null, label: 'No project' },
                        ...projects
                            .filter((p) => !p.archived || p.id === form.project_id)
                            .map((p) => ({
                                value: p.id,
                                label: p.name,
                                icon: <Dot color={p.color} />
                            }))
                    ]}
                    selected={form.project_id}
                    onSelect={(value) => set('project_id', value)}
                    onClose={() => setPickingProject(false)}
                />
            )}
            {statusUi}
        </KeyboardAvoidingView>
    );
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
    <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        {children}
    </View>
);

const Dot = ({ color }: { color: string }) => (
    <View style={[styles.dot, { backgroundColor: color }]} />
);

const box = {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 8
};

const styles = StyleSheet.create({
    root: { flex: 1 },
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
    content: { padding: 16, gap: 16 },
    field: { gap: 6 },
    label: { color: colors.muted, fontSize: 13 },
    input: { ...box, color: colors.text, fontSize: 16, padding: 12 },
    titleInput: { fontSize: 18, fontWeight: '600' },
    notes: { minHeight: 96, textAlignVertical: 'top' },
    picker: {
        ...box,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: 48,
        paddingHorizontal: 12
    },
    pair: { flexDirection: 'row', gap: 8 },
    priority: { ...box, flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
    dot: { width: 10, height: 10, borderRadius: 5 },
    text: { color: colors.text, fontSize: 16 },
    muted: { color: colors.muted, fontSize: 16 },
    save: { color: colors.accent, fontSize: 16, fontWeight: '700' },
    disabled: { opacity: 0.4 },
    delete: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    error: { color: colors.danger, fontSize: 16 }
});
