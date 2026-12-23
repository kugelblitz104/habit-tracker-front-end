import type { TaskRead } from '@kugelblitz104/habit-tracker-data/api';
import { useCreateTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/create-tasks';
import { useTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-tasks';
import { sortSubtasks } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/subtasks';
import { isClosedStatus } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-ranking';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { router } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';
import { StatusGlyph } from './task-meta';
import { colors } from './theme';
import { useTaskStatus } from './use-task-status';

/** A task's subtasks. Changes here save straight away, like on the web. */
export const Subtasks = ({ parent }: { parent: TaskRead }) => {
    const query = useTasks({
        profileId: parent.profile_id,
        parentId: parent.id,
        includeClosed: true
    });
    const createTask = useCreateTask();
    const { setStatus } = useTaskStatus();
    const [title, setTitle] = useState('');

    const subtasks = sortSubtasks(query.data?.tasks ?? []);
    const doneCount = subtasks.filter((t) => isClosedStatus(t.status ?? 0)).length;

    const add = () => {
        const trimmed = title.trim();
        if (!trimmed || createTask.isPending) return;
        createTask.mutate(
            {
                profile_id: parent.profile_id,
                parent_id: parent.id,
                title: trimmed,
                sort_order: Math.max(0, ...subtasks.map((t) => t.sort_order ?? 0)) + 1
            },
            {
                onSuccess: () => setTitle(''),
                onError: (error) => Alert.alert(apiErrorMessage(error, 'Failed to add subtask'))
            }
        );
    };

    return (
        <View>
            <Text style={styles.label}>
                Subtasks{subtasks.length > 0 && ` · ${doneCount}/${subtasks.length}`}
            </Text>
            {query.isLoading && <ActivityIndicator color={colors.text} />}
            {query.error && (
                <Text style={styles.error}>
                    {apiErrorMessage(query.error, 'Could not load subtasks')}
                </Text>
            )}
            {subtasks.map((subtask) => {
                const closed = isClosedStatus(subtask.status ?? 0);
                return (
                    <View key={subtask.id} style={styles.row}>
                        <Pressable
                            accessibilityRole='checkbox'
                            accessibilityLabel={subtask.title}
                            accessibilityState={{ checked: closed }}
                            onPress={() =>
                                setStatus(subtask, closed ? TaskStatus.OPEN : TaskStatus.DONE)
                            }
                            style={styles.status}
                        >
                            <StatusGlyph status={subtask.status ?? TaskStatus.OPEN} size={20} />
                        </Pressable>
                        <Pressable
                            accessibilityRole='button'
                            onPress={() => router.push(`/task/${subtask.id}`)}
                            style={styles.body}
                        >
                            <Text style={[styles.title, closed && styles.closed]}>
                                {subtask.title}
                            </Text>
                        </Pressable>
                    </View>
                );
            })}
            <TextInput
                accessibilityLabel='New subtask title'
                style={styles.input}
                placeholder='Add a subtask…'
                placeholderTextColor={colors.muted}
                value={title}
                onChangeText={setTitle}
                onSubmitEditing={add}
                submitBehavior='submit'
                returnKeyType='done'
            />
        </View>
    );
};

const styles = StyleSheet.create({
    label: { color: colors.muted, fontSize: 13 },
    row: { flexDirection: 'row', alignItems: 'center' },
    status: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    body: { flex: 1, minHeight: 44, justifyContent: 'center' },
    title: { color: colors.text, fontSize: 16 },
    closed: { color: colors.muted, textDecorationLine: 'line-through' },
    input: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 8,
        color: colors.text,
        fontSize: 16,
        padding: 12,
        marginTop: 6
    },
    error: { color: colors.danger }
});
