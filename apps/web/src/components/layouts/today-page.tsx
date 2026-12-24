import { PageShell } from '@/components/layouts/page-shell';
import { QueryState } from '@/components/ui/query-state';
import { RollingNumber } from '@/components/ui/rolling-number';
import { TodaySchedule } from '@/features/calendar/components/today-schedule';
import { ActiveTimerPanel } from '@/features/time-entries/components/active-timer-panel';
import { CountdownSection } from '@/features/countdowns/components/countdown-section';
import { HabitDetailPane } from '@/features/habits/components/details/habit-detail-pane';
import { TodayHabitsPanel } from '@/features/habits/components/today/today-habits-panel';
import { useHabitDetailPane } from '@/features/habits/hooks/use-habit-detail-pane';
import { ReconciliationNudge } from '@/features/reconciliation/components/reconciliation-nudge';
import { useProjects } from '@kugelblitz104/habit-tracker-data/features/projects/api/get-projects';
import { useProjectsById } from '@/features/projects/hooks/use-projects-by-id';
import { useTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-tasks';
import { BandSection } from '@/features/tasks/components/band-section';
import { CompletedSection } from '@/features/tasks/components/completed-section';
import {
    TaskCaptureBar,
    type TaskCaptureDraft
} from '@/features/tasks/components/task-capture-bar';
import { TaskCaptureForm } from '@/features/tasks/components/task-capture-form';
import { TaskDetailPane } from '@/features/tasks/components/task-detail-pane';
import { useTaskDetailPane } from '@/features/tasks/hooks/use-task-detail-pane';
import { useTaskStatusChange } from '@/features/tasks/hooks/use-task-status-change';
import {
    countGroupedTasks,
    groupTasksByBand
} from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-bands';
import { formatShortDate } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-format';
import type { SluggedEntity } from '@/lib/entity-ref';
import { useStartTaskTimer } from '@/features/time-entries/hooks/use-start-task-timer';
import {
    parseServerDate,
    toLocalDateString
} from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { useAuth } from '@/lib/auth-context';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { useCallback, useMemo, useState } from 'react';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const TodayDashboard = () => {
    const { activeProfile, activeProfileId } = useAuth();
    const profileId = activeProfileId ?? undefined;

    const tasksQuery = useTasks({ profileId });
    const projectsQuery = useProjects({ profileId });
    // Closed tasks (for the "done today" count under the header).
    const closedQuery = useTasks({ profileId, closedOnly: true });
    const handleStartTimer = useStartTaskTimer(activeProfileId);

    // Shift+Enter / + in the capture bar expands it into the full details form,
    // carrying the parsed draft along. `null` = collapsed (plain capture bar).
    const [captureDraft, setCaptureDraft] = useState<TaskCaptureDraft | null>(null);

    // The Whenever band starts collapsed on every visit; opening it is not remembered.
    const [hideWhenever, setHideWhenever] = useState(true);
    const toggleHideWhenever = useCallback(() => setHideWhenever((prev) => !prev), []);

    const {
        isWide,
        notesTaskId,
        subtasksTaskId,
        selectedEditTaskId,
        editIntent,
        toggleNotes,
        toggleSubtasks,
        selectEdit,
        closeEdit
    } = useTaskDetailPane();
    const { selectedHabitId, selectHabit, closeHabit } = useHabitDetailPane();

    // Only ONE side pane at a time: selecting a habit closes the task editor and
    // vice versa. Wrapped here at the page level so the hooks stay independent.
    const handleSelectHabit = useCallback(
        (habitId: number) => {
            closeEdit();
            selectHabit(habitId);
        },
        [closeEdit, selectHabit]
    );
    const handleSelectEdit = useCallback(
        (task: SluggedEntity, editing?: boolean) => {
            closeHabit();
            selectEdit(task, editing);
        },
        [closeHabit, selectEdit]
    );

    const tasks = tasksQuery.data?.tasks ?? [];
    // Keyed by id (not the task object) so the pane stays open even after a task
    // leaves the active list — e.g. once it's completed — instead of the layout
    // snapping back to full width.
    const showPane = isWide && (selectedEditTaskId !== null || selectedHabitId !== null);

    const projectsById = useProjectsById(projectsQuery.data?.projects);

    const grouped = useMemo(() => groupTasksByBand(tasks), [tasks]);

    // Rendered-band count only, so the "N open" figure never includes tasks
    // (e.g. an unknown/hidden band) shown nowhere.
    const openCount = useMemo(() => countGroupedTasks(grouped), [grouped]);

    const headerDate = useMemo(() => {
        const now = new Date();
        return `${WEEKDAYS[now.getDay()]}, ${formatShortDate(now)}`;
    }, []);

    // Status roll-up shown under the header: in-progress (incl. scheduled) and
    // blocked (incl. needs-info) count top-level tasks only; "done today" counts
    // every task and subtask completed today.
    const statusCounts = useMemo(() => {
        const topLevel = tasks.filter((t) => t.parent_id == null);
        const inProgress = topLevel.filter(
            (t) => t.status === TaskStatus.IN_PROGRESS || t.status === TaskStatus.SCHEDULED
        ).length;
        const blocked = topLevel.filter(
            (t) => t.status === TaskStatus.BLOCKED || t.status === TaskStatus.NEEDS_INFO
        ).length;
        const todayKey = toLocalDateString(new Date());
        // Counts both top-level tasks and subtasks completed today — finishing a
        // subtask is real progress and should show in the tally.
        const doneToday = (closedQuery.data?.tasks ?? []).filter(
            (t) =>
                t.status === TaskStatus.DONE &&
                t.closed_date != null &&
                toLocalDateString(parseServerDate(t.closed_date)) === todayKey
        ).length;
        return { inProgress, blocked, doneToday };
    }, [tasks, closedQuery.data]);

    const handleStatusChange = useTaskStatusChange(tasks);

    return (
        <PageShell
            isWide={isWide}
            showPane={showPane}
            pane={
                <>
                    <TaskDetailPane
                        taskId={selectedEditTaskId}
                        onClose={closeEdit}
                        defaultEditing={editIntent}
                    />

                    <HabitDetailPane
                        habitId={selectedHabitId}
                        isWide={isWide}
                        onClose={closeHabit}
                    />
                </>
            }
        >
            {/* Header */}
            <header className='mb-[30px]'>
                <h1 className='font-display text-title font-bold tracking-[-0.01em] text-text-primary'>
                    {headerDate}
                </h1>
                <div className='mt-1.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 font-mono sm:gap-x-2 text-label'>
                    <span className='text-text-muted'>
                        <RollingNumber value={openCount} /> open
                    </span>
                    <span className='text-text-faint'>·</span>
                    <span className='text-text-muted'>
                        <RollingNumber value={statusCounts.inProgress} /> in progress
                    </span>
                    <span className='text-text-faint'>·</span>
                    <span
                        style={
                            statusCounts.blocked > 0
                                ? { color: 'var(--color-danger)' }
                                : { color: 'var(--color-text-muted)' }
                        }
                    >
                        <RollingNumber value={statusCounts.blocked} /> blocked
                    </span>
                    <span className='text-text-faint'>·</span>
                    <span className='text-text-muted'>
                        <RollingNumber value={statusCounts.doneToday} /> done today
                    </span>
                </div>
            </header>

            {captureDraft !== null && activeProfileId ? (
                <TaskCaptureForm
                    profileId={activeProfileId}
                    initial={captureDraft}
                    onClose={() => setCaptureDraft(null)}
                />
            ) : (
                <TaskCaptureBar
                    profileId={activeProfileId}
                    onExpand={setCaptureDraft}
                    disabled={!activeProfileId}
                />
            )}

            <QueryState
                isError={tasksQuery.isError}
                errorMessage='Failed to load tasks.'
                size='md'
                className='mb-6'
            />

            {/* Renders nothing unless there is something to decide and it has
                been a while. Reads only queries this page already holds, so it
                costs no extra requests. */}
            <ReconciliationNudge />

            {grouped.map(({ band, tasks: bandTasks }) => (
                <BandSection
                    key={band}
                    band={band}
                    tasks={bandTasks}
                    projectsById={projectsById}
                    onStatusChange={handleStatusChange}
                    notesTaskId={notesTaskId}
                    selectedEditTaskId={selectedEditTaskId}
                    onToggleNotes={toggleNotes}
                    onSelectEdit={handleSelectEdit}
                    subtasksTaskId={subtasksTaskId}
                    onToggleSubtasks={toggleSubtasks}
                    onStartTimer={handleStartTimer}
                    emptyHint={band === 'now' ? 'Nothing needs you right now.' : undefined}
                    collapsible={band === 'whenever'}
                    collapsed={band === 'whenever' ? hideWhenever : undefined}
                    onToggleCollapsed={band === 'whenever' ? toggleHideWhenever : undefined}
                />
            ))}

            <ActiveTimerPanel />

            <TodayHabitsPanel
                profile={activeProfile}
                onSelectHabit={isWide ? handleSelectHabit : undefined}
            />

            <TodaySchedule />

            <CountdownSection profileId={activeProfileId} />

            <CompletedSection
                profileId={activeProfileId}
                onSelectTask={handleSelectEdit}
                selectedTaskId={selectedEditTaskId}
            />
        </PageShell>
    );
};
