import type { ProjectRead, TaskCreate } from '@kugelblitz104/habit-tracker-data/api';
import { useCreateTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/create-tasks';
import { parseTaskInput } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/parse-task-input';
import { formatShortDate } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-format';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { parseLocalDate } from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { matchByName } from '@kugelblitz104/habit-tracker-data/lib/match-by-name';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';
import { PRIORITIES } from './task-meta';
import { colors } from './theme';

type TaskCaptureProps = {
    profileId: number | null;
    /** Undefined until the projects have loaded. */
    projects: ProjectRead[] | undefined;
};

/** One-line quick add with the web app's shortcuts: `!high >fri *8-16 @project ~30 -notes`. */
export const TaskCapture = ({ profileId, projects }: TaskCaptureProps) => {
    const [value, setValue] = useState('');
    const createTask = useCreateTask();
    const parsed = parseTaskInput(value, new Date());

    const preview = [
        parsed.priority != null && `${PRIORITIES[parsed.priority]?.label} priority`,
        parsed.scheduledDate &&
            `Scheduled ${formatShortDate(parseLocalDate(parsed.scheduledDate))}`,
        parsed.dueDate && `Due ${formatShortDate(parseLocalDate(parsed.dueDate))}`,
        parsed.projectName && `@${parsed.projectName}`,
        parsed.estimatedMinutes != null && `~${parsed.estimatedMinutes}m`,
        parsed.notes && 'Notes'
    ].filter(Boolean);

    const create = (projectId?: number) => {
        if (profileId == null) return;
        const data: TaskCreate = {
            profile_id: profileId,
            title: parsed.cleanTitle,
            priority: parsed.priority,
            notes: parsed.notes,
            estimated_effort: parsed.estimatedMinutes,
            due_date: parsed.dueDate,
            project_id: projectId
        };
        if (parsed.scheduledDate) {
            // The backend drops scheduled dates from tasks in any other status.
            data.scheduled_date = parsed.scheduledDate;
            data.status = TaskStatus.SCHEDULED;
        }
        createTask.mutate(data, {
            onSuccess: () => setValue(''),
            onError: (error) => Alert.alert(apiErrorMessage(error, 'Failed to add task'))
        });
    };

    const submit = () => {
        if (!parsed.cleanTitle || createTask.isPending) return;
        if (!parsed.projectName) return create();
        if (!projects) return Alert.alert('Projects are still loading. Please try again.');
        const projectId = matchByName(projects, parsed.projectName);
        if (projectId != null) return create(projectId);
        Alert.alert(`No project called “${parsed.projectName}”`, undefined, [
            { text: 'Keep editing', style: 'cancel' },
            { text: 'Add without a project', onPress: () => create() }
        ]);
    };

    return (
        <View style={styles.container}>
            <TextInput
                accessibilityLabel='Add a task'
                style={styles.input}
                placeholder='Add a task…  !high >fri @project'
                placeholderTextColor={colors.muted}
                value={value}
                onChangeText={setValue}
                onSubmitEditing={submit}
                submitBehavior='submit'
                returnKeyType='done'
                editable={!createTask.isPending}
            />
            {preview.length > 0 && <Text style={styles.preview}>{preview.join(' · ')}</Text>}
        </View>
    );
};

const styles = StyleSheet.create({
    container: { marginBottom: 8 },
    input: {
        backgroundColor: colors.surface,
        borderColor: colors.border,
        borderWidth: 1,
        borderRadius: 8,
        color: colors.text,
        padding: 12,
        fontSize: 16
    },
    preview: { color: colors.accent, marginTop: 6, marginLeft: 4 }
});
