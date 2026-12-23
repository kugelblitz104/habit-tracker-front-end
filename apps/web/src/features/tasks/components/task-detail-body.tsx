import type { ProjectRead } from '@kugelblitz104/habit-tracker-data/api';
import { Button } from '@/components/ui/buttons/button';
import { useProjects } from '@kugelblitz104/habit-tracker-data/features/projects/api/get-projects';
import { TaskTimeLog } from '@/features/time-entries/components/task-time-log';
import { useAuth } from '@/lib/auth-context';
import { sanitizeMultilineText } from '@/lib/input-sanitization';
import { offsetLabel } from '@/features/notifications/utils/reminder-offsets';
import { Bell, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { toast } from 'react-toastify';
import { TaskIntegrationActions } from '@/features/integrations/components/task-integration-actions';
import { useTask, useTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-tasks';
import { useDeleteTaskWithConfirm } from '../hooks/use-delete-task-with-confirm';
import { useTaskStatusChange } from '../hooks/use-task-status-change';
import { renderTaskMarkdown } from '../utils/task-markdown';
import { TaskDetailHeader } from './task-detail-header';
import { TaskDetailSubtasks } from './task-detail-subtasks';
import { TaskDetailTimestamps } from './task-detail-timestamps';
import { TaskEditor } from './task-editor';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';

type TaskDetailBodyProps = {
    taskId: number;
    /** Close the whole surface (pane X / route back), and after delete. */
    onClose?: () => void;
    /** Report edit-mode changes up so a host can drop card chrome, etc. */
    onEditingChange?: (editing: boolean) => void;
    /** Open straight into the edit form (e.g. the context menu's "Edit…"). */
    defaultEditing?: boolean;
};

/**
 * Read-only task detail with an inline edit mode, mirroring the habit detail
 * pattern. The view shows all task info plus an editable time log; the Edit
 * pencil flips to the plain TaskEditor (which has no time log). Reused by the
 * Today side pane and the full-page task route.
 */
export const TaskDetailBody = ({
    taskId,
    onClose,
    onEditingChange,
    defaultEditing = false
}: TaskDetailBodyProps) => {
    const { activeProfile } = useAuth();
    const showEstimatedEffort = activeProfile?.show_estimated_effort ?? false;
    const { pathname, search } = useLocation();
    const originPath = `${pathname}${search}`;

    const taskQuery = useTask({ taskId });
    const task = taskQuery.data ?? null;

    const [isEditing, setIsEditing] = useState(defaultEditing);
    useEffect(() => onEditingChange?.(isEditing), [isEditing, onEditingChange]);

    const projectsQuery = useProjects({ profileId: task?.profile_id, includeArchived: true });
    const project = useMemo(
        () =>
            task?.project_id != null
                ? (projectsQuery.data?.projects?.find((p) => p.id === task.project_id) ?? null)
                : null,
        [task?.project_id, projectsQuery.data]
    );

    // Subtasks for the Markdown copy (the profile's tasks filtered to this
    // parent). Only meaningful for a top-level task; the query is shared with
    // the rest of the app so it's already warm.
    const subtasksQuery = useTasks({ profileId: task?.profile_id, includeClosed: true });

    const { deleteWithConfirm, isPending: isDeletePending } = useDeleteTaskWithConfirm();

    // Single-task list: the hook only needs it to recover the previous status
    // for the undo toast.
    const handleStatusChange = useTaskStatusChange(task ? [task] : []);

    const isClosed = task?.status === TaskStatus.CANCELLED || task?.status === TaskStatus.DONE;

    const handleCopy = async () => {
        if (!task) return;
        const subtasks = (subtasksQuery.data?.tasks ?? []).filter((t) => t.parent_id === task.id);
        const projectsById = new Map<number, ProjectRead>(
            (projectsQuery.data?.projects ?? []).map((p) => [p.id, p])
        );
        try {
            await navigator.clipboard.writeText(renderTaskMarkdown(task, subtasks, projectsById));
            toast.success('Task copied as Markdown');
        } catch {
            toast.error('Failed to copy task');
        }
    };

    if (!task) {
        return (
            <div className='p-4 font-mono text-meta text-text-faint'>
                {taskQuery.isError ? 'Failed to load task.' : 'Loading…'}
            </div>
        );
    }

    if (isEditing) {
        return (
            <div className='flex flex-col gap-3'>
                <div className='flex items-center justify-between gap-3'>
                    <h2 className='font-mono text-meta font-semibold uppercase tracking-[0.16em] text-text-muted'>
                        Edit task
                    </h2>
                    {/* Raw <button>, not <Button>: the icon variant's rounded-button
                        border replaces the deliberate rounded-full shape and shifts
                        the hover target from text-secondary to text-primary. Floor
                        added directly instead. */}
                    <button
                        type='button'
                        onClick={() => setIsEditing(false)}
                        aria-label='Back to task'
                        title='Back to task'
                        className='shrink-0 inline-flex items-center justify-center rounded-full p-1 text-text-faint transition-colors hover:text-text-secondary min-h-[28px] min-w-[28px] pointer-coarse:min-h-[44px] pointer-coarse:min-w-[44px]'
                    >
                        <X size={16} />
                    </button>
                </div>
                <TaskEditor
                    key={task.id}
                    task={task}
                    onClose={() => setIsEditing(false)}
                    onDeleted={onClose}
                />
            </div>
        );
    }

    const notes = sanitizeMultilineText(task.notes ?? '');

    const handleDelete = () => deleteWithConfirm(task.id, { onSuccess: onClose });

    return (
        <div className='flex flex-col gap-4'>
            {/* Header + meta grouped tightly (matches habit detail spacing). */}
            <TaskDetailHeader
                task={task}
                project={project}
                originPath={originPath}
                showEstimatedEffort={showEstimatedEffort}
                onStatusChange={(status) => handleStatusChange(task.id, status)}
                onEdit={() => setIsEditing(true)}
                onClose={onClose}
                onCopy={handleCopy}
            />

            {/* Notes */}
            {notes && (
                <div>
                    <h3 className='mb-1 font-mono text-label uppercase tracking-[0.14em] text-text-faint'>
                        Notes
                    </h3>
                    <p className='whitespace-pre-wrap font-display text-body leading-relaxed text-text-secondary'>
                        {notes}
                    </p>
                </div>
            )}

            {/* Subtasks (complete toggles; add/remove happens in edit) */}
            {task.parent_id == null && !isClosed && (
                <TaskDetailSubtasks profileId={task.profile_id} parentId={task.id} />
            )}

            {/* Editable time log */}
            <TaskTimeLog profileId={task.profile_id} taskId={task.id} />

            {/* Link this task to an external work item, and publish it out when a
                connection exists. Only top-level tasks: subtasks stay lean, and one
                that needs a link can be promoted to a full task. */}
            {task.parent_id == null && !isClosed && <TaskIntegrationActions task={task} />}

            {/* Per-task reminder overrides; a null list means the profile default. */}
            {(
                [
                    ['Due reminders', task.due_reminder_offsets],
                    ['Scheduled reminders', task.scheduled_reminder_offsets]
                ] as const
            ).map(
                ([label, offsets]) =>
                    offsets != null && (
                        <p
                            key={label}
                            className='flex items-center gap-1.5 font-mono text-meta text-text-secondary'
                        >
                            <Bell size={12} aria-hidden='true' />
                            {label}: {offsets.length ? offsets.map(offsetLabel).join(', ') : 'none'}
                        </p>
                    )
            )}

            {/* Record keeping: created / updated / closed */}
            <TaskDetailTimestamps
                createdDate={task.created_date}
                updatedDate={task.updated_date}
                closedDate={task.closed_date}
            />

            {/* Footer: delete */}
            <div className='flex justify-start'>
                <Button
                    variant='ghost'
                    size='sm'
                    onClick={handleDelete}
                    disabled={isDeletePending}
                    className='font-mono hover:brightness-125'
                    style={{
                        fontSize: '13px',
                        borderColor: 'var(--danger-border)',
                        color: 'var(--color-danger)'
                    }}
                >
                    <Trash2 size={13} />
                    {isDeletePending ? 'Deleting…' : 'Delete task'}
                </Button>
            </div>
        </div>
    );
};
