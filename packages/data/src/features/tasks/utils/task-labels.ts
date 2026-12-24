import { TaskStatus, type TaskBand } from '../../../types/types';

/** Order the status pickers show. */
export const STATUS_ORDER: TaskStatus[] = [
    TaskStatus.OPEN,
    TaskStatus.IN_PROGRESS,
    TaskStatus.SCHEDULED,
    TaskStatus.BLOCKED,
    TaskStatus.NEEDS_INFO,
    TaskStatus.PENDING,
    TaskStatus.DEFERRED,
    TaskStatus.DONE,
    TaskStatus.CANCELLED
];

export const STATUS_LABELS: Record<TaskStatus, string> = {
    [TaskStatus.OPEN]: 'Open',
    [TaskStatus.IN_PROGRESS]: 'In progress',
    [TaskStatus.SCHEDULED]: 'Scheduled',
    [TaskStatus.BLOCKED]: 'Blocked',
    [TaskStatus.NEEDS_INFO]: 'Needs info',
    [TaskStatus.PENDING]: 'Pending',
    [TaskStatus.DEFERRED]: 'Deferred',
    [TaskStatus.DONE]: 'Done',
    [TaskStatus.CANCELLED]: 'Cancelled'
};

/** Indexed by priority value. */
export const PRIORITY_LABELS = ['None', 'Low', 'Medium', 'High'] as const;

export const BAND_LABELS: Record<Exclude<TaskBand, 'hidden'>, string> = {
    now: 'Needs attention',
    soon: 'Soon',
    whenever: 'Whenever'
};
