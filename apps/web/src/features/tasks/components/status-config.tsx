import { STATUS_LABELS } from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-labels';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';

export type StatusMeta = {
    status: TaskStatus;
    label: string;
    /** Accent color (CSS value) for the round control glyph + picker highlight. */
    color: string;
    /** Meta-pill text/bg CSS values; null when the status shows no pill (open). */
    pillText: string | null;
    pillBg: string | null;
};

/**
 * Per-status presentation — mirrors the README task-status palette. The glyph
 * itself lives in `StatusGlyph` (keyed off `status`); this map carries the
 * accent color + meta-pill tokens.
 */
export const STATUS_META: Record<TaskStatus, StatusMeta> = {
    [TaskStatus.OPEN]: {
        status: TaskStatus.OPEN,
        label: STATUS_LABELS[TaskStatus.OPEN],
        color: 'var(--color-text-muted)',
        pillText: null,
        pillBg: null
    },
    [TaskStatus.IN_PROGRESS]: {
        status: TaskStatus.IN_PROGRESS,
        label: STATUS_LABELS[TaskStatus.IN_PROGRESS],
        color: 'var(--color-status-inprogress)',
        pillText: 'var(--status-inprogress-pill-text)',
        pillBg: 'var(--status-inprogress-pill-bg)'
    },
    [TaskStatus.SCHEDULED]: {
        status: TaskStatus.SCHEDULED,
        label: STATUS_LABELS[TaskStatus.SCHEDULED],
        color: 'var(--color-status-scheduled)',
        pillText: 'var(--status-scheduled-pill-text)',
        pillBg: 'var(--status-scheduled-pill-bg)'
    },
    [TaskStatus.BLOCKED]: {
        status: TaskStatus.BLOCKED,
        label: STATUS_LABELS[TaskStatus.BLOCKED],
        color: 'var(--color-status-blocked)',
        pillText: 'var(--status-blocked-pill-text)',
        pillBg: 'var(--status-blocked-pill-bg)'
    },
    [TaskStatus.NEEDS_INFO]: {
        status: TaskStatus.NEEDS_INFO,
        label: STATUS_LABELS[TaskStatus.NEEDS_INFO],
        color: 'var(--color-status-needsinfo)',
        pillText: 'var(--status-needsinfo-pill-text)',
        pillBg: 'var(--status-needsinfo-pill-bg)'
    },
    [TaskStatus.PENDING]: {
        status: TaskStatus.PENDING,
        label: STATUS_LABELS[TaskStatus.PENDING],
        color: 'var(--color-status-pending)',
        pillText: 'var(--status-pending-pill-text)',
        pillBg: 'var(--status-pending-pill-bg)'
    },
    [TaskStatus.DEFERRED]: {
        status: TaskStatus.DEFERRED,
        label: STATUS_LABELS[TaskStatus.DEFERRED],
        color: 'var(--color-status-deferred)',
        pillText: 'var(--status-deferred-pill-text)',
        pillBg: 'var(--status-deferred-pill-bg)'
    },
    [TaskStatus.DONE]: {
        status: TaskStatus.DONE,
        label: STATUS_LABELS[TaskStatus.DONE],
        color: 'var(--color-status-done-check)',
        pillText: 'var(--color-status-done-check)',
        pillBg: 'rgba(63, 107, 74, 0.35)'
    },
    [TaskStatus.CANCELLED]: {
        status: TaskStatus.CANCELLED,
        label: STATUS_LABELS[TaskStatus.CANCELLED],
        color: 'var(--color-status-cancelled)',
        pillText: 'var(--color-status-cancelled)',
        pillBg: 'rgba(87, 82, 74, 0.2)'
    }
};
