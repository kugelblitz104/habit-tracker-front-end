import type { TaskRead, TaskUpdate } from '@kugelblitz104/habit-tracker-data/api';
import { useProjects } from '@kugelblitz104/habit-tracker-data/features/projects/api/get-projects';
import { useDeleteTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/delete-tasks';
import { useTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-tasks';
import { useUpdateTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/update-tasks';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from 'react-native';
import { DateField } from './date-field';
import { Dot, Field, FormScreen, formStyles as styles, Segments, useUnsavedGuard } from './form-ui';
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

    const leave = useUnsavedGuard(dirty, () => setEdits({}));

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
        <FormScreen
            title={task.parent_id == null ? 'Task' : 'Subtask'}
            canSave={canSave}
            onSave={save}
            overlay={statusUi}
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
                <Segments
                    options={PRIORITIES.map((p, value) => ({ ...p, value }))}
                    selected={form.priority}
                    onSelect={(value) => set('priority', value)}
                />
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
        </FormScreen>
    );
};
