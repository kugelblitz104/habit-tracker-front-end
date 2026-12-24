import type { ProjectRead, TaskRead } from '@kugelblitz104/habit-tracker-data/api';
import {
    getDueInfo,
    getScheduledLabel
} from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-format';
import { isClosedStatus } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-ranking';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PRIORITIES, StatusGlyph, statusMeta } from './task-meta';
import { colors } from './theme';

type TaskRowProps = {
    task: TaskRead;
    project?: ProjectRead;
    today: Date;
    onStatusPress: () => void;
};

export const TaskRow = ({ task, project, today, onStatusPress }: TaskRowProps) => {
    const status = task.status ?? TaskStatus.OPEN;
    const closed = isClosedStatus(status);
    const due = closed ? null : getDueInfo(task.due_date, today);
    const priority = PRIORITIES[task.priority ?? 0];
    const statusLabel = statusMeta(status).label;
    const detail =
        status === TaskStatus.SCHEDULED
            ? getScheduledLabel(task.scheduled_date, task.scheduled_time)
            : status === TaskStatus.BLOCKED && task.block_reason
              ? `blocked · ${task.block_reason}`
              : null;

    const meta: { text: string; color?: string }[] = [];
    if (due) meta.push({ text: due.label, color: due.hot ? colors.now : undefined });
    if (!closed && task.priority && priority)
        meta.push({ text: priority.label.toLowerCase(), color: priority.color });
    if (detail) meta.push({ text: detail, color: statusMeta(status).color });
    if (project) meta.push({ text: project.name, color: project.color });
    if (task.subtask_count)
        meta.push({ text: `${task.subtask_done_count ?? 0}/${task.subtask_count} subtasks` });

    return (
        <View style={styles.row}>
            <Pressable
                accessibilityRole='button'
                accessibilityLabel={`${task.title}, status: ${statusLabel}. Change status`}
                onPress={onStatusPress}
                style={styles.status}
            >
                <StatusGlyph status={status} />
            </Pressable>
            <Pressable
                accessibilityRole='button'
                accessibilityLabel={[task.title, ...meta.map((m) => m.text)].join(', ')}
                onPress={() => router.push(`/task/${task.id}`)}
                style={styles.body}
            >
                <Text style={[styles.title, closed && styles.closed]} numberOfLines={2}>
                    {task.title}
                </Text>
                {meta.length > 0 && (
                    <Text style={styles.meta} numberOfLines={1}>
                        {meta.map(({ text, color }, i) => (
                            <Text key={i} style={color ? { color } : undefined}>
                                {i > 0 && <Text style={styles.meta}> · </Text>}
                                {text}
                            </Text>
                        ))}
                    </Text>
                )}
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center' },
    status: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    body: { flex: 1, minHeight: 48, justifyContent: 'center', paddingVertical: 8 },
    title: { color: colors.text, fontSize: 16 },
    closed: { color: colors.muted, textDecorationLine: 'line-through' },
    meta: { color: colors.muted, fontSize: 13, marginTop: 2 }
});
