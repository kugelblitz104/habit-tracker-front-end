import type { TaskRead, TaskUpdate } from '@kugelblitz104/habit-tracker-data/api';
import { Button } from '@/components/ui/buttons/button';
import {
    formFieldClass,
    formFieldStyle,
    formLabelClass
} from '@/components/ui/forms/form-field-styles';
import { useAuth } from '@/lib/auth-context';
import { sanitizeMultilineText } from '@/lib/input-sanitization';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { modeToOffsets, offsetsToMode } from '@/features/notifications/utils/reminder-offsets';
import { Trash2 } from 'lucide-react';
import { useEffect, useState, type KeyboardEvent } from 'react';
import { toast } from 'react-toastify';
import { useTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-tasks';
import { useUpdateTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/update-tasks';
import { useDeleteTaskWithConfirm } from '../hooks/use-delete-task-with-confirm';
import { StatusControl } from './status-control';
import { TaskReminderField } from './task-reminder-field';
import { SubtaskSection } from './subtask-section';
import { useTimeEntrySummary } from '@kugelblitz104/habit-tracker-data/features/time-entries/api/get-time-entries';
import { formatHumanDuration } from '@kugelblitz104/habit-tracker-data/features/time-entries/utils/format-duration';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import {
    DateTimeField,
    EstimatedEffortField,
    NotesField,
    ParentTaskField,
    PriorityField,
    ProjectField
} from './task-form-fields';

const sameOffsets = (a: number[] | null, b: number[] | null) =>
    a === b || (a != null && b != null && a.length === b.length && a.every((v, i) => v === b[i]));

type TaskEditorProps = {
    task: TaskRead;
    /** Leave the editor (Cancel, or after a successful save). */
    onClose: () => void;
    /** Called after a successful delete; falls back to onClose when omitted.
     *  Lets a host (e.g. the detail view) close the whole surface rather than
     *  just returning to a now-deleted task's read view. */
    onDeleted?: () => void;
};

/**
 * Inline detail panel opened by tapping a task title. Edits title, notes,
 * priority, due date/time, scheduled date/time, project and (when blocked) block
 * reason, then saves
 * via a partial PATCH that only sends changed fields. Bands are server-computed,
 * so a priority/due change may relocate the task once the list refetches.
 */
export const TaskEditor = ({ task, onClose, onDeleted }: TaskEditorProps) => {
    const { activeProfile, profiles } = useAuth();
    const taskProfile = profiles.find((p) => p.id === task.profile_id) ?? activeProfile;
    const showEstimatedEffort = activeProfile?.show_estimated_effort ?? false;
    const updateTask = useUpdateTask();
    const { deleteWithConfirm, isPending: isDeletePending } = useDeleteTaskWithConfirm();

    const status = (task.status ?? TaskStatus.OPEN) as TaskStatus;
    const isBlocked = status === TaskStatus.BLOCKED;
    const isScheduled = status === TaskStatus.SCHEDULED;

    const [title, setTitle] = useState(task.title);
    const [notes, setNotes] = useState(task.notes ?? '');
    const [priority, setPriority] = useState(task.priority ?? 0);
    const [dueDate, setDueDate] = useState(task.due_date ?? '');
    const [dueTime, setDueTime] = useState(task.due_time ?? '');
    const [scheduledDate, setScheduledDate] = useState(task.scheduled_date ?? '');
    const [scheduledTime, setScheduledTime] = useState(task.scheduled_time ?? '');
    const [projectId, setProjectId] = useState<number | null>(task.project_id ?? null);
    const [parentId, setParentId] = useState<number | null>(task.parent_id ?? null);
    const [estimatedEffort, setEstimatedEffort] = useState<number | null>(
        task.estimated_effort ?? null
    );
    const [blockReason, setBlockReason] = useState(task.block_reason ?? '');
    const [dueMode, setDueMode] = useState(offsetsToMode(task.due_reminder_offsets));
    const [dueCustom, setDueCustom] = useState<number[]>(task.due_reminder_offsets ?? []);
    const [scheduledMode, setScheduledMode] = useState(
        offsetsToMode(task.scheduled_reminder_offsets)
    );
    const [scheduledCustom, setScheduledCustom] = useState<number[]>(
        task.scheduled_reminder_offsets ?? []
    );

    // Parent-task candidates for demote/re-parent: the profile's other
    // top-level tasks. A task that itself has subtasks can't become a subtask
    // (subtasks nest one level deep), so the field is hidden in that case.
    const canReparent = (task.subtask_count ?? 0) === 0;
    const tasksQuery = useTasks({
        profileId: task.profile_id,
        includeClosed: true,
        queryConfig: { enabled: canReparent }
    });
    const parentOptions = (tasksQuery.data?.tasks ?? [])
        .filter((t) => t.parent_id == null && t.id !== task.id)
        .map((t) => ({ id: t.id, title: t.title }));

    // Actual tracked time for this task (sum of completed entries), shown beside
    // the estimate for a quick est-vs-actual read.
    const summaryQuery = useTimeEntrySummary({ profileId: task.profile_id });
    const trackedSeconds =
        summaryQuery.data?.per_task?.find((row) => row.task_id === task.id)?.total_seconds ?? 0;

    // Scheduled date/time only apply while the task is Scheduled. Whenever the
    // selected status is anything else, drop the local values so the field starts
    // clean if the task returns to Scheduled and no stale scheduled values are sent
    // on save. (The backend also nulls these for non-scheduled tasks.)
    useEffect(() => {
        if (!isScheduled) {
            setScheduledDate('');
            setScheduledTime('');
        }
    }, [isScheduled]);

    // Status writes immediately, matching the subtask rows in this same editor
    // and the control's behaviour on every other surface.
    const handleStatusSelect = (next: TaskStatus) => {
        if (next === status) return;
        updateTask.mutate(
            { taskId: task.id, data: { status: next } },
            {
                onError: (error) =>
                    toast.error(
                        apiErrorMessage(error, 'Failed to update status. Please try again.')
                    )
            }
        );
    };

    /**
     * Mirror a follow-up the status picker just persisted into local state.
     * Without this the stale local copy wins on Save: `buildPatch` diffs against
     * `task`, so an untouched empty field would be sent back as null and wipe
     * the value the picker had written seconds earlier.
     */
    const applyFollowUp = (patch: TaskUpdate) => {
        if (patch.block_reason !== undefined) setBlockReason(patch.block_reason ?? '');
        if (patch.scheduled_date !== undefined) setScheduledDate(patch.scheduled_date ?? '');
        if (patch.scheduled_time !== undefined) setScheduledTime(patch.scheduled_time ?? '');
    };

    // Assemble a partial PATCH containing only fields that actually changed.
    const buildPatch = (): TaskUpdate | null => {
        const patch: TaskUpdate = {};

        const trimmedTitle = title.trim();
        if (trimmedTitle && trimmedTitle !== task.title) patch.title = trimmedTitle;

        const cleanNotes = sanitizeMultilineText(notes);
        const currentNotes = sanitizeMultilineText(task.notes ?? '');
        if (cleanNotes !== currentNotes) patch.notes = cleanNotes.length ? cleanNotes : null;

        if (priority !== (task.priority ?? 0)) patch.priority = priority;

        if (dueDate !== (task.due_date ?? '')) patch.due_date = dueDate || null;
        if (dueTime !== (task.due_time ?? '')) patch.due_time = dueTime || null;

        if (scheduledDate !== (task.scheduled_date ?? ''))
            patch.scheduled_date = scheduledDate || null;
        if (scheduledTime !== (task.scheduled_time ?? ''))
            patch.scheduled_time = scheduledTime || null;

        if (projectId !== (task.project_id ?? null)) patch.project_id = projectId;

        if (parentId !== (task.parent_id ?? null)) patch.parent_id = parentId;

        if (estimatedEffort !== (task.estimated_effort ?? null))
            patch.estimated_effort = estimatedEffort;

        // null (Default) is sent explicitly; omitting the key leaves the override alone.
        const dueOffsets = modeToOffsets(dueMode, dueCustom);
        if (!sameOffsets(dueOffsets, task.due_reminder_offsets ?? null))
            patch.due_reminder_offsets = dueOffsets;
        const scheduledOffsets = modeToOffsets(scheduledMode, scheduledCustom);
        if (!sameOffsets(scheduledOffsets, task.scheduled_reminder_offsets ?? null))
            patch.scheduled_reminder_offsets = scheduledOffsets;

        if (isBlocked) {
            const trimmedReason = blockReason.trim();
            if (trimmedReason !== (task.block_reason ?? ''))
                patch.block_reason = trimmedReason || null;
        }

        return Object.keys(patch).length > 0 ? patch : null;
    };

    const canSave = title.trim().length > 0 && !updateTask.isPending;

    const handleSave = () => {
        if (!canSave) return;
        const emptyCustom =
            (dueMode === 'custom' && dueCustom.length === 0) ||
            (isScheduled && scheduledMode === 'custom' && scheduledCustom.length === 0);
        if (emptyCustom) {
            toast.error('Add a reminder, or choose None.');
            return;
        }
        const patch = buildPatch();
        if (!patch) {
            onClose();
            return;
        }
        updateTask.mutate(
            { taskId: task.id, data: patch },
            {
                onSuccess: () => onClose(),
                // Keep the panel open with the user's edits intact on failure.
                onError: (error) =>
                    toast.error(apiErrorMessage(error, 'Failed to save changes. Please try again.'))
            }
        );
    };

    // Hard-delete: confirm first (deletion is irreversible), then remove the task.
    // The delete mutation invalidates the ['tasks'] / project caches, so the task
    // drops out of every band once the confirmation resolves.
    const handleDelete = () => deleteWithConfirm(task.id, { onSuccess: onDeleted ?? onClose });

    // Shift+Enter saves the task from anywhere in the editor — including the notes
    // textarea, where plain Enter inserts a newline. Plain Enter keeps its native
    // behavior everywhere; the subtask rapid-add input stops propagation on Enter
    // to add a subtask, so that key never reaches this bubble-phase handler either.
    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== 'Enter' || !e.shiftKey || e.defaultPrevented) return;
        e.preventDefault();
        handleSave();
    };

    return (
        <div
            className='mt-3 flex flex-col gap-3 rounded-button border p-3'
            style={formFieldStyle}
            onKeyDown={handleKeyDown}
        >
            {/* Title */}
            <div>
                <label className={formLabelClass} htmlFor={`task-title-${task.id}`}>
                    Title
                </label>
                <input
                    id={`task-title-${task.id}`}
                    type='text'
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={`${formFieldClass} font-display text-body text-text-primary`}
                    style={formFieldStyle}
                />
            </div>

            {/* Status: the same control every other surface uses, and like the
                subtask rows below it, it writes on pick rather than waiting for
                Save. Cancel therefore does not revert it. */}
            <div>
                <span className={formLabelClass}>Status</span>
                <div className='-ml-[7px]'>
                    <StatusControl
                        status={status}
                        onSelect={handleStatusSelect}
                        followUp={{
                            taskId: task.id,
                            blockReason: task.block_reason,
                            scheduledDate: task.scheduled_date,
                            scheduledTime: task.scheduled_time,
                            onSaved: applyFollowUp
                        }}
                        band='whenever'
                        withLabel
                    />
                </div>
            </div>

            {/* Notes / description */}
            <NotesField id={`task-notes-${task.id}`} value={notes} onChange={setNotes} />

            {/* Block reason — only when the task is blocked. */}
            {isBlocked && (
                <div>
                    <label className={formLabelClass} htmlFor={`task-block-${task.id}`}>
                        Block reason
                    </label>
                    <input
                        id={`task-block-${task.id}`}
                        type='text'
                        value={blockReason}
                        onChange={(e) => setBlockReason(e.target.value)}
                        placeholder='What is this blocked on?'
                        className={`${formFieldClass} placeholder:text-text-faint`}
                        style={formFieldStyle}
                    />
                </div>
            )}

            {/* Subtasks — only on top-level tasks (one level deep); a subtask
                being edited never shows its own nested section. */}
            {task.parent_id == null && <SubtaskSection parent={task} />}

            {/* Priority — full-size labeled options; each shows what the level does. */}
            <PriorityField value={priority} onChange={setPriority} />

            {/* Due date (+ optional time) */}
            <DateTimeField
                label='Due'
                date={dueDate}
                time={dueTime}
                onDateChange={setDueDate}
                onTimeChange={setDueTime}
                dateAriaLabel='Due date'
                timeAriaLabel='Due time'
            />

            {/* Scheduled date (+ optional time) — only editable while the task is
                Scheduled; the date drives banding and is surfaced on the card's
                scheduled pill. */}
            {isScheduled && (
                <DateTimeField
                    label='Scheduled for'
                    date={scheduledDate}
                    time={scheduledTime}
                    onDateChange={setScheduledDate}
                    onTimeChange={setScheduledTime}
                    dateAriaLabel='Scheduled date'
                    timeAriaLabel='Scheduled time'
                />
            )}

            {/* Reminder overrides use the task's own profile. An existing override stays
                visible with the toggle off so it can be reset to Default. */}
            {(taskProfile?.notify_task_due || dueMode !== 'default') && (
                <TaskReminderField
                    label='Due'
                    mode={dueMode}
                    custom={dueCustom}
                    profileOffsets={taskProfile?.task_due_reminder_offsets ?? []}
                    onModeChange={setDueMode}
                    onCustomChange={setDueCustom}
                />
            )}
            {isScheduled && (taskProfile?.notify_task_scheduled || scheduledMode !== 'default') && (
                <TaskReminderField
                    label='Scheduled'
                    mode={scheduledMode}
                    custom={scheduledCustom}
                    profileOffsets={taskProfile?.task_scheduled_reminder_offsets ?? []}
                    onModeChange={setScheduledMode}
                    onCustomChange={setScheduledCustom}
                />
            )}

            {/* Estimated effort (+ actual tracked time for a quick comparison).
                Field visibility is a per-profile preference. */}
            {showEstimatedEffort && (
                <div>
                    <EstimatedEffortField
                        id={`task-estimate-${task.id}`}
                        value={estimatedEffort}
                        onChange={setEstimatedEffort}
                    />
                    {trackedSeconds > 0 && (
                        <p className='mt-1 font-mono text-label text-text-faint'>
                            {formatHumanDuration(trackedSeconds)} tracked
                        </p>
                    )}
                </div>
            )}

            {/* Project */}
            <ProjectField
                id={`task-project-${task.id}`}
                profileId={task.profile_id}
                value={projectId}
                onChange={setProjectId}
            />

            {/* Parent task — demote to a subtask (or detach) when this task has
                no subtasks of its own. */}
            {canReparent && (
                <ParentTaskField
                    id={`task-parent-${task.id}`}
                    value={parentId}
                    onChange={setParentId}
                    options={parentOptions}
                />
            )}

            {/* Footer: destructive Delete on the left (mirrors the habit detail
                footer), Cancel / Save on the right. */}
            <div className='mt-1 flex items-center justify-between gap-2'>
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
                <div className='flex items-center gap-2'>
                    {/* variant='subtle' base color (text-faint) is close to but not
                        identical to the original text-muted; left as the variant's
                        default rather than forced via style, so the hover transition
                        to text-secondary still works. */}
                    <Button variant='subtle' size='md' onClick={onClose} className='font-display'>
                        Cancel
                    </Button>
                    <Button
                        variant='primary'
                        size='md'
                        onClick={handleSave}
                        disabled={!canSave}
                        className='font-display'
                    >
                        {updateTask.isPending ? 'Saving…' : 'Save'}
                    </Button>
                </div>
            </div>
        </div>
    );
};
