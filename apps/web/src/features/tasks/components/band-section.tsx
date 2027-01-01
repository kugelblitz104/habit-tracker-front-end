import { BAND_LABELS } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-labels';
import type { ProjectRead, TaskRead } from '@kugelblitz104/habit-tracker-data/api';
import type { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useExitingRows } from '../hooks/use-exiting-rows';
import { upwardFrom } from '../utils/task-bands';
import type { SluggedEntity } from '@/lib/entity-ref';
import { Button } from '@/components/ui/buttons/button';
import { SectionHeader } from './section-header';
import { TaskRow, type ActiveBand } from './task-row';

type BandMeta = {
    label: string;
    labelColor: string;
};

const BAND_META: Record<ActiveBand, BandMeta> = {
    now: { label: BAND_LABELS.now, labelColor: 'var(--color-now-accent)' },
    soon: { label: BAND_LABELS.soon, labelColor: 'var(--color-soon-label)' },
    whenever: { label: BAND_LABELS.whenever, labelColor: 'var(--color-whenever-label)' }
};

export type BandSectionProps = {
    band: ActiveBand;
    tasks: TaskRead[];
    projectsById: Map<number, ProjectRead>;
    onStatusChange: (taskId: number, status: TaskStatus) => void;
    /** Task whose inline notes peek is open, or null. */
    notesTaskId: number | null;
    /** Task selected for the edit detail pane/overlay, or null. */
    selectedEditTaskId: number | null;
    onToggleNotes: (taskId: number) => void;
    /** Passed the task, not just its id, so the detail URL can use its slug. */
    onSelectEdit: (task: SluggedEntity, editing?: boolean) => void;
    /** Task whose subtask quick-clear checklist is open, or null. */
    subtasksTaskId?: number | null;
    onToggleSubtasks?: (taskId: number) => void;
    /** Start a timer attached to a task (from the context menu). */
    onStartTimer?: (taskId: number) => void;
    /** Extra node in the header (e.g. the 2c "also on Today ↗" note). */
    headerAccessory?: ReactNode;
    /** Show a subtle empty hint instead of hiding when there are no tasks. */
    emptyHint?: string;
    /** Make the section header a collapse toggle (used for Whenever on Today). */
    collapsible?: boolean;
    collapsed?: boolean;
    onToggleCollapsed?: () => void;
};

/**
 * One urgency band: an uppercase mono label + count, then its tasks. Whenever is
 * dimmed via `opacity: var(--quiet)` so Focus mode can hush it. Empty bands are
 * hidden unless an `emptyHint` is supplied (Now only, per the README).
 *
 * Today is the only surface that renders bands as sections; /tasks and
 * /projects/:id both go through TaskListView instead.
 */
export const BandSection = ({
    band,
    tasks,
    projectsById,
    onStatusChange,
    notesTaskId,
    selectedEditTaskId,
    onToggleNotes,
    onSelectEdit,
    subtasksTaskId,
    onToggleSubtasks,
    onStartTimer,
    headerAccessory,
    emptyHint,
    collapsible,
    collapsed,
    onToggleCollapsed
}: BandSectionProps) => {
    const { rows, exitingStatus, holdIfClosing } = useExitingRows(tasks);
    if (rows.length === 0 && !emptyHint) return null;

    const meta = BAND_META[band];
    const isQuiet = band === 'whenever';

    // The last row(s) open their status picker upward so it never covers the
    // section below.
    const upwardIdx = upwardFrom(rows.length);

    const label = <SectionHeader label={meta.label} color={meta.labelColor} count={tasks.length} />;

    // The band body (tasks, or the empty hint). Only collapsible bands wrap this
    // in the animated overflow-hidden container.
    const content =
        rows.length === 0 ? (
            <p className='font-mono text-meta text-text-faint'>{emptyHint}</p>
        ) : (
            <div
                className='overflow-hidden rounded-card border'
                style={{
                    backgroundColor: 'var(--surface-card-bg)',
                    borderColor: 'var(--surface-card-border)'
                }}
            >
                {rows.map((task, i) => (
                    <div
                        key={task.id}
                        className={i === 0 ? '' : 'border-t'}
                        style={{ borderColor: 'var(--surface-card-border)' }}
                    >
                        <TaskRow
                            task={task}
                            band={band}
                            project={
                                task.project_id != null
                                    ? projectsById.get(task.project_id)
                                    : undefined
                            }
                            onStatusChange={(status) => {
                                holdIfClosing(task, status);
                                onStatusChange(task.id, status);
                            }}
                            notesOpen={notesTaskId === task.id}
                            editing={selectedEditTaskId === task.id}
                            onToggleNotes={() => onToggleNotes(task.id)}
                            onSelectEdit={(editing) => onSelectEdit(task, editing)}
                            subtasksOpen={subtasksTaskId === task.id}
                            onToggleSubtasks={
                                onToggleSubtasks ? () => onToggleSubtasks(task.id) : undefined
                            }
                            onStartTimer={onStartTimer ? () => onStartTimer(task.id) : undefined}
                            openUpward={i >= upwardIdx}
                            isFirst={i === 0}
                            isLast={i === rows.length - 1}
                            exitingStatus={exitingStatus(task.id)}
                        />
                    </div>
                ))}
            </div>
        );

    return (
        <section className='mb-[30px]' style={isQuiet ? { opacity: 'var(--quiet)' } : undefined}>
            <div className='mb-2.5 flex items-center gap-2'>
                {collapsible ? (
                    <Button
                        variant='subtle'
                        size='sm'
                        onClick={onToggleCollapsed}
                        aria-expanded={!collapsed}
                        className='hover:opacity-80'
                    >
                        {label}
                        <ChevronRight
                            size={13}
                            className={`text-text-faint transition-transform ${
                                collapsed ? '' : 'rotate-90'
                            }`}
                        />
                    </Button>
                ) : (
                    label
                )}
                {headerAccessory}
            </div>

            {collapsible ? (
                // Whenever collapse: animate grid rows (0fr <-> 1fr) so it glides
                // shut/open; the inner overflow-hidden clips the sliding content.
                // Portaled status/context popovers escape the clip. The explicit
                // minmax(0,1fr) column keeps rows from widening the track to a
                // nowrap title's full width (see the note in task-row.tsx).
                <div
                    className={`grid grid-cols-[minmax(0,1fr)] transition-[grid-template-rows] duration-300 ease-out ${
                        collapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]'
                    }`}
                >
                    <div className='overflow-hidden'>{content}</div>
                </div>
            ) : (
                content
            )}
        </section>
    );
};
