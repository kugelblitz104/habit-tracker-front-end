import { buttonClass, buttonStyle } from '@/components/ui/buttons/button-styles';
import { useClosedTasks } from '@kugelblitz104/habit-tracker-data/features/tasks/api/get-closed-tasks';
import { useUpdateTask } from '@kugelblitz104/habit-tracker-data/features/tasks/api/update-tasks';
import { parseServerDate } from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { Disclosure, DisclosureButton, DisclosurePanel } from '@headlessui/react';
import { ChevronRight } from 'lucide-react';
import { toast } from 'react-toastify';
import { passesDateFilter, type TaskControlsState } from '../utils/task-controls';
import { formatShortDate } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-format';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import type { SluggedEntity } from '@/lib/entity-ref';
import { StatusControl } from './status-control';

type CompletedSectionProps = {
    profileId: number | null | undefined;
    /** Scope to a single project's closed tasks (project view). */
    projectId?: number | null;
    /**
     * Open a closed task's detail (title click). Omit to render titles inert.
     * Passed the task, not just its id, so the detail URL can use its slug.
     */
    onSelectTask?: (task: SluggedEntity) => void;
    /** Task currently open in the detail pane, for highlight. */
    selectedTaskId?: number | null;
    /** Current controls — used to apply the date-range filter to closed tasks
     *  (this section fetches its own list, bypassing buildTaskSections). */
    controls?: TaskControlsState;
};

/** closed_date is a UTC instant, so the day it names is the reader's local one. */
export const formatClosed = (closed: string | null | undefined): string | null => {
    if (!closed) return null;
    return formatShortDate(parseServerDate(closed));
};

/**
 * Collapsed "Completed & closed" disclosure. Shows a count; when open lists the
 * profile's hidden (done/cancelled) tasks with completion dates. Cancelled tasks
 * are struck through with an ✕. Dimmed via `opacity: var(--quiet)`.
 */
export const CompletedSection = ({
    profileId,
    projectId,
    onSelectTask,
    selectedTaskId,
    controls
}: CompletedSectionProps) => {
    const query = useClosedTasks({
        profileId: profileId ?? undefined,
        projectId: projectId ?? undefined
    });
    // Subtasks (`parent_id` set) never surface as top-level rows — a closed
    // subtask shows only via its parent's progress count, so the disclosure
    // count also reflects top-level tasks only. The active date-range filter (if
    // any) is applied here too so "completed in the last 3 weeks" narrows this
    // list as well as the active bands.
    const tasks = (query.data?.tasks ?? []).filter(
        (task) => task.parent_id == null && (!controls || passesDateFilter(task, controls))
    );
    // Both filters above are client-side and neither is expressible to the
    // server (`parent_id` selects one parent's children, not "top level only"),
    // so an exact total is only knowable once every page is held. Until then the
    // count says how many it is actually showing and marks that there are more.
    const countLabel = `${tasks.length}${query.hasNextPage ? '+' : ''}`;
    const updateTask = useUpdateTask();

    // Reopen / re-close via the shared status picker. Setting status back to
    // open/active clears closed_date server-side and recomputes the band; the
    // ['tasks', { profileId }] invalidation covers both this (hidden) list and
    // the active-band lists, so the task moves back into the surface.
    const handleStatusChange = (taskId: number, status: TaskStatus) => {
        updateTask.mutate(
            { taskId, data: { status } },
            {
                onError: (error) =>
                    toast.error(apiErrorMessage(error, 'Failed to update task. Please try again.'))
            }
        );
    };

    return (
        // The top margin is what separates this from the active list above it,
        // which ends flush with its own last row. It collapses against the band
        // sections' `mb-[30px]` on Today rather than adding to it.
        <section className='mt-[34px] mb-[30px]' style={{ opacity: 'var(--quiet)' }}>
            {/* `open` comes off DisclosureButton, not Disclosure: Disclosure
                renders a Fragment, and a render-prop child of a Fragment-rendering
                Headless UI component gets cloned with `data-headlessui-state` —
                which React rejects on a fragment ("Invalid prop supplied to
                React.Fragment"). DisclosureButton renders a real <button>, so the
                same state is available there without the warning. */}
            <Disclosure>
                {/* Styled via the Button variant='subtle' size='sm' tokens directly
                    (not the <Button> element) so DisclosureButton keeps owning the
                    native button and its {open} render prop for aria-expanded and
                    the chevron rotation. Color forced via style, not a competing
                    text-* class, since the variant's own text color class would
                    otherwise win or lose unpredictably by stylesheet order. */}
                <DisclosureButton
                    className={`${buttonClass({ variant: 'subtle', size: 'sm' })} w-full justify-start gap-2 active:scale-100! font-mono text-meta font-semibold uppercase tracking-[0.16em]`}
                    style={{ ...buttonStyle('subtle'), color: 'var(--color-whenever-label)' }}
                >
                    {({ open }) => (
                        <>
                            Closed
                            <span className='font-normal text-text-faint'>{countLabel}</span>
                            <ChevronRight
                                size={14}
                                className={`transition-transform ${open ? 'rotate-90' : ''}`}
                            />
                        </>
                    )}
                </DisclosureButton>
                {/* Animate open/close by sliding grid rows (0fr <-> 1fr)
                    instead of popping; `transition` keeps the panel
                    mounted through the leave so it can glide shut. The
                    explicit minmax(0,1fr) column stops a nowrap row title
                    from widening the track (see note in task-row.tsx). */}
                <DisclosurePanel
                    transition
                    className='grid grid-cols-[minmax(0,1fr)] grid-rows-[1fr] transition-all duration-300 ease-out data-closed:grid-rows-[0fr] data-closed:opacity-0'
                >
                    <div className='overflow-hidden'>
                        {tasks.length === 0 ? (
                            <p className='mt-3 font-mono text-meta text-text-faint'>
                                Nothing closed yet.
                            </p>
                        ) : (
                            <ul className='mt-3 flex flex-col'>
                                {tasks.map((task) => {
                                    const status = (task.status ?? TaskStatus.DONE) as TaskStatus;
                                    const cancelled = status === TaskStatus.CANCELLED;
                                    const closed = formatClosed(task.closed_date);
                                    return (
                                        <li
                                            key={task.id}
                                            className='flex items-center gap-2 border-b py-2'
                                            style={{
                                                borderColor: 'var(--color-whenever-ring)'
                                            }}
                                        >
                                            <StatusControl
                                                status={status}
                                                onSelect={(next) =>
                                                    handleStatusChange(task.id, next)
                                                }
                                                followUp={{
                                                    taskId: task.id,
                                                    blockReason: task.block_reason,
                                                    scheduledDate: task.scheduled_date,
                                                    scheduledTime: task.scheduled_time
                                                }}
                                                band='whenever'
                                                openUpward
                                            />
                                            {onSelectTask ? (
                                                <button
                                                    type='button'
                                                    onClick={() => onSelectTask(task)}
                                                    aria-pressed={selectedTaskId === task.id}
                                                    className={`min-w-0 flex-1 truncate text-left font-display text-body text-text-muted transition-colors hover:text-text-secondary ${
                                                        cancelled ? 'line-through' : ''
                                                    }`}
                                                    title={task.title}
                                                >
                                                    {task.title}
                                                </button>
                                            ) : (
                                                <span
                                                    className={`min-w-0 flex-1 truncate font-display text-body text-text-muted ${
                                                        cancelled ? 'line-through' : ''
                                                    }`}
                                                >
                                                    {task.title}
                                                </span>
                                            )}
                                            {closed && (
                                                <span className='shrink-0 font-mono text-label text-text-faint'>
                                                    {closed}
                                                </span>
                                            )}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        {query.hasNextPage && (
                            <button
                                type='button'
                                onClick={() => void query.fetchNextPage()}
                                disabled={query.isFetchingNextPage}
                                className='mt-3 w-full rounded-button border py-2 font-mono text-label uppercase tracking-[0.08em] text-text-muted transition-colors hover:text-text-secondary disabled:opacity-50'
                                style={{ borderColor: 'var(--color-whenever-ring)' }}
                            >
                                {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
                            </button>
                        )}
                    </div>
                </DisclosurePanel>
            </Disclosure>
        </section>
    );
};
