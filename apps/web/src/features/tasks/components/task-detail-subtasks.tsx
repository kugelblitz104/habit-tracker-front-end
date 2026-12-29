import { Button } from '@/components/ui/buttons/button';
import { formFieldClass, formFieldStyle } from '@/components/ui/forms/form-field-styles';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { toast } from 'react-toastify';
import { markJustCreated } from '@/lib/just-created';
import { useCreateTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/create-tasks';
import { useDeleteTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/delete-tasks';
import { useTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-tasks';
import { taskKeys } from '@kugelblitz104/habit-tracker-data/features/tasks/api/query-keys';
import { useUpdateTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/update-tasks';
import { sortSubtasks } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/subtasks';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { SubtaskRow } from './subtask-row';

type TaskDetailSubtasksProps = {
    /** Profile the subtasks belong to (undefined while the parent is loading). */
    profileId: number | undefined;
    parentId: number;
};

/**
 * TaskDetailBody's subtasks list - an inline manager so subtasks can be added,
 * renamed, completed and deleted without opening the edit form. (Re-parenting a
 * subtask is a more structural change, so it lives in the editor's
 * SubtaskSection instead.) Fetches this parent's subtasks directly via
 * `parent_id` (closed ones included, so completed subtasks stay visible struck
 * through). Renders even with zero subtasks so the add input is always
 * available.
 */
export const TaskDetailSubtasks = ({ profileId, parentId }: TaskDetailSubtasksProps) => {
    const queryClient = useQueryClient();
    const subtasksQuery = useTasks({ profileId, parentId, includeClosed: true });
    const createTask = useCreateTask();
    const updateTask = useUpdateTask();
    const deleteTask = useDeleteTask();

    const [hideDone, setHideDone] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const inputRef = useRef<HTMLInputElement>(null);

    const allSubtasks = useMemo(
        () => sortSubtasks(subtasksQuery.data?.tasks ?? []),
        [subtasksQuery.data]
    );

    const doneCount = allSubtasks.filter((s) => s.status === TaskStatus.DONE).length;
    const subtasks = hideDone
        ? allSubtasks.filter((s) => s.status !== TaskStatus.DONE)
        : allSubtasks;

    // Refresh this parent's single-task query so its subtask counts stay current
    // (add/delete responses don't carry the parent's id).
    const invalidateParent = () =>
        queryClient.invalidateQueries({ queryKey: taskKeys.detail(parentId) });

    const changeStatus = (subtaskId: number, status: TaskStatus) => {
        updateTask.mutate(
            { taskId: subtaskId, data: { status } },
            {
                onError: (error) =>
                    toast.error(
                        apiErrorMessage(error, 'Failed to update subtask. Please try again.')
                    )
            }
        );
    };

    const renameSubtask = (subtaskId: number, title: string) => {
        updateTask.mutate(
            { taskId: subtaskId, data: { title } },
            {
                onError: (error) =>
                    toast.error(
                        apiErrorMessage(error, 'Failed to rename subtask. Please try again.')
                    )
            }
        );
    };

    const deleteSubtask = (subtaskId: number) => {
        deleteTask.mutate(subtaskId, {
            onSuccess: invalidateParent,
            onError: (error) =>
                toast.error(apiErrorMessage(error, 'Failed to delete subtask. Please try again.'))
        });
    };

    // Enter adds and clears immediately, keeping focus for rapid entry; new
    // subtasks land at the bottom of the list (sort_order past the max).
    const handleCreate = () => {
        if (profileId == null) return;
        const title = newTitle.trim();
        if (!title) return;
        setNewTitle('');
        const nextOrder = allSubtasks.reduce((max, t) => Math.max(max, t.sort_order ?? 0), 0) + 1;
        createTask.mutate(
            { profile_id: profileId, parent_id: parentId, title, sort_order: nextOrder },
            {
                onSuccess: (subtask) => {
                    markJustCreated('task', subtask.id);
                    invalidateParent();
                },
                onError: (error) => {
                    toast.error(apiErrorMessage(error, 'Failed to add subtask. Please try again.'));
                    setNewTitle((current) => current || title);
                }
            }
        );
        inputRef.current?.focus();
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        // Swallow Enter so the host pane doesn't save or close.
        if (e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();
            handleCreate();
        }
    };

    return (
        <div>
            <div className='mb-1.5 flex items-center justify-between gap-2'>
                <h3 className='font-mono text-label uppercase tracking-[0.14em] text-text-faint'>
                    Subtasks{allSubtasks.length > 0 ? ` · ${doneCount}/${allSubtasks.length}` : ''}
                </h3>
                {doneCount > 0 && (
                    <Button
                        variant='subtle'
                        size='sm'
                        onClick={() => setHideDone((v) => !v)}
                        className='font-mono uppercase tracking-[0.12em]'
                        style={{ fontSize: '12px' }}
                    >
                        {hideDone ? 'Show done' : 'Hide done'}
                    </Button>
                )}
            </div>

            <div className='flex flex-col gap-1'>
                {subtasks.map((subtask) => (
                    <SubtaskRow
                        key={subtask.id}
                        subtask={subtask}
                        variant='view'
                        onStatusChange={(status) => changeStatus(subtask.id, status)}
                        onRename={(title) => renameSubtask(subtask.id, title)}
                        actions={
                            // Raw <button>, not <Button>: the danger-red hover is
                            // the affordance that this is destructive, and a
                            // variant's own hover class competes with a caller's
                            // hover class of the same type (unpredictable winner by
                            // stylesheet order) - style would freeze the hover
                            // entirely. The row's title/rename button sits only
                            // ~12px away, too close for expandHitArea, so the floor
                            // is added as a visible min-h/min-w instead.
                            <button
                                type='button'
                                onClick={() => deleteSubtask(subtask.id)}
                                disabled={deleteTask.isPending}
                                aria-label={`Delete subtask "${subtask.title}"`}
                                title='Delete subtask'
                                className='shrink-0 inline-flex items-center justify-center rounded-full p-1 text-text-faint transition-colors hover:text-[var(--color-danger)] disabled:cursor-not-allowed disabled:opacity-50 min-h-[28px] min-w-[28px] pointer-coarse:min-h-[44px] pointer-coarse:min-w-[44px]'
                            >
                                <Trash2 size={13} />
                            </button>
                        }
                    />
                ))}
            </div>

            <input
                ref={inputRef}
                type='text'
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder='Add a subtask… (Enter)'
                aria-label='New subtask title'
                className={`${formFieldClass} mt-2 placeholder:text-text-faint pointer-coarse:min-h-[44px]`}
                style={formFieldStyle}
            />
        </div>
    );
};
