import type { TaskRead } from '@kugelblitz104/habit-tracker-data/api';
import { useUpdateTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/update-tasks';
import { isClosedStatus } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-ranking';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { OptionSheet } from './option-sheet';
import { STATUSES, StatusGlyph, statusMeta } from './task-meta';
import { colors } from './theme';

const UNDO_MS = 5000;

/**
 * Status changes for a screen. Call `pickStatus` with a task and render
 * `statusUi`, which holds the picker and the undo bar shown after closing a
 * task. `onNeedsDetail` runs when the new status has a field to fill in.
 */
export const useTaskStatus = (onNeedsDetail?: (taskId: number) => void) => {
    const updateTask = useUpdateTask();
    const [picking, setPicking] = useState<TaskRead | null>(null);
    const [closed, setClosed] = useState<{ taskId: number; from: number; to: number } | null>(null);

    useEffect(() => {
        if (!closed) return;
        const timer = setTimeout(() => setClosed(null), UNDO_MS);
        return () => clearTimeout(timer);
    }, [closed]);

    const save = (taskId: number, status: number, onSuccess?: () => void) =>
        updateTask.mutate(
            { taskId, data: { status } },
            {
                onSuccess,
                onError: (error) =>
                    Alert.alert(apiErrorMessage(error, 'Failed to update task status'))
            }
        );

    const setStatus = (task: TaskRead, status: TaskStatus) => {
        const from = task.status ?? TaskStatus.OPEN;
        if (status === from) return;
        save(task.id, status, () => {
            if (isClosedStatus(status)) setClosed({ taskId: task.id, from, to: status });
            else if (status === TaskStatus.BLOCKED || status === TaskStatus.SCHEDULED)
                onNeedsDetail?.(task.id);
        });
    };

    const statusUi = (
        <>
            {picking && (
                <OptionSheet
                    title={picking.title}
                    options={STATUSES.map(({ value, label }) => ({
                        value,
                        label,
                        icon: <StatusGlyph status={value} />
                    }))}
                    selected={(picking.status ?? TaskStatus.OPEN) as TaskStatus}
                    onSelect={(status) => setStatus(picking, status)}
                    onClose={() => setPicking(null)}
                />
            )}
            {closed && (
                <View accessibilityLiveRegion='polite' style={styles.undoBar}>
                    <Text style={styles.undoText}>
                        Task {statusMeta(closed.to).label.toLowerCase()}
                    </Text>
                    <Pressable
                        accessibilityRole='button'
                        hitSlop={12}
                        onPress={() => {
                            save(closed.taskId, closed.from);
                            setClosed(null);
                        }}
                    >
                        <Text style={styles.undoAction}>Undo</Text>
                    </Pressable>
                </View>
            )}
        </>
    );

    return { pickStatus: setPicking, setStatus, statusUi };
};

const styles = StyleSheet.create({
    undoBar: {
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 16,
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: colors.border,
        borderRadius: 8,
        padding: 16
    },
    undoText: { color: colors.text },
    undoAction: { color: colors.accent, fontWeight: '700' }
});
