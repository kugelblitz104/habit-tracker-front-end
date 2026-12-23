import type { ProjectRead, TaskRead } from '@kugelblitz104/habit-tracker-data/api';
import { useProjects } from '@kugelblitz104/habit-tracker-data/features/projects/api/get-projects';
import { useClosedTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-closed-tasks';
import { invalidateTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/query-keys';
import { useTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-tasks';
import { groupTasksByBand } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-bands';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    SectionList,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from './app-context';
import { ScreenHeader } from './screen-header';
import { TaskCapture } from './task-capture';
import { BANDS } from './task-meta';
import { TaskRow } from './task-row';
import { colors } from './theme';
import { useTaskStatus } from './use-task-status';
import { useToday } from './use-today';

export const TaskList = () => {
    const queryClient = useQueryClient();
    const today = useToday();
    const { profileId, profilesLoading, profilesError } = useApp();
    const tasksQuery = useTasks({ profileId });
    const projectsQuery = useProjects({ profileId, includeArchived: true });
    const { pickStatus, statusUi } = useTaskStatus((id) => router.push(`/task/${id}`));
    const [showClosed, setShowClosed] = useState(false);

    const projects = projectsQuery.data?.projects;
    const projectsById = useMemo(() => new Map(projects?.map((p) => [p.id, p])), [projects]);
    const sections = useMemo(
        () =>
            groupTasksByBand(tasksQuery.data?.tasks ?? [], today)
                .filter((group) => group.tasks.length > 0)
                .map(({ band, tasks }) => ({ ...BANDS[band], data: tasks })),
        [tasksQuery.data, today]
    );

    const error = profilesError ?? tasksQuery.error;
    const renderRow = (task: TaskRead) => (
        <TaskRow
            key={task.id}
            task={task}
            project={projectsById.get(task.project_id ?? -1)}
            today={today}
            onStatusPress={() => pickStatus(task)}
        />
    );

    return (
        <SafeAreaView edges={['top']} style={styles.container}>
            <ScreenHeader title='Tasks' />
            <TaskCapture
                profileId={profileId}
                projects={projects?.filter((p: ProjectRead) => !p.archived)}
            />
            {profilesLoading || tasksQuery.isLoading ? (
                <ActivityIndicator color={colors.text} style={styles.loading} />
            ) : (
                <SectionList
                    sections={sections}
                    keyExtractor={(task) => String(task.id)}
                    keyboardShouldPersistTaps='handled'
                    stickySectionHeadersEnabled={false}
                    contentContainerStyle={styles.list}
                    refreshControl={
                        <RefreshControl
                            refreshing={false}
                            onRefresh={() => {
                                void invalidateTasks(queryClient);
                                void projectsQuery.refetch();
                            }}
                        />
                    }
                    renderSectionHeader={({ section }) => (
                        <Text
                            accessibilityRole='header'
                            style={[styles.section, { color: section.color }]}
                        >
                            {section.label} {section.data.length}
                        </Text>
                    )}
                    renderItem={({ item }) => renderRow(item)}
                    ListEmptyComponent={
                        <Text style={error ? styles.error : styles.muted}>
                            {error
                                ? apiErrorMessage(error, 'Could not load tasks')
                                : 'No open tasks. Add one above.'}
                        </Text>
                    }
                    ListFooterComponent={
                        <View>
                            <Pressable
                                accessibilityRole='button'
                                accessibilityState={{ expanded: showClosed }}
                                onPress={() => setShowClosed(!showClosed)}
                                style={styles.footerButton}
                            >
                                <Text style={styles.muted}>
                                    {showClosed ? 'Hide closed' : 'Show closed'}
                                </Text>
                            </Pressable>
                            {showClosed && (
                                <ClosedTasks profileId={profileId} renderRow={renderRow} />
                            )}
                        </View>
                    }
                />
            )}
            {statusUi}
        </SafeAreaView>
    );
};

type ClosedTasksProps = {
    profileId: number | null;
    renderRow: (task: TaskRead) => React.ReactNode;
};

const ClosedTasks = ({ profileId, renderRow }: ClosedTasksProps) => {
    const query = useClosedTasks({ profileId });
    const tasks = (query.data?.tasks ?? []).filter((task) => task.parent_id == null);

    if (query.isLoading) return <ActivityIndicator color={colors.text} />;
    return (
        <>
            {query.error ? (
                <Text style={styles.error}>
                    {apiErrorMessage(query.error, 'Could not load closed tasks')}
                </Text>
            ) : (
                tasks.length === 0 && <Text style={styles.muted}>Nothing closed yet.</Text>
            )}
            {tasks.map(renderRow)}
            {query.hasNextPage && (
                <Pressable
                    accessibilityRole='button'
                    disabled={query.isFetchingNextPage}
                    onPress={() => void query.fetchNextPage()}
                    style={styles.footerButton}
                >
                    <Text style={styles.muted}>
                        {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
                    </Text>
                </Pressable>
            )}
        </>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background, paddingHorizontal: 16 },
    loading: { marginTop: 32 },
    list: { paddingBottom: 80 },
    section: { fontSize: 13, fontWeight: '600', marginTop: 16, marginBottom: 4 },
    footerButton: { minHeight: 48, justifyContent: 'center', marginTop: 16 },
    muted: { color: colors.muted },
    error: { color: colors.danger }
});
