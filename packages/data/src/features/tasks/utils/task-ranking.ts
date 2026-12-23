import type { TaskRead } from '../../../api';
import { TaskStatus } from '../../../types/types';

/**
 * Inter-status sort rank (lower = higher up the list). Drives the "smart" sort
 * on every task surface: what you're actively doing floats to the top, then the
 * things you can act on, then the things parked on someone/something else, with
 * deferred always last among active statuses and done/cancelled at the very
 * bottom. Within a single rank, tasks fall back to priority + due date.
 *
 *   in progress → open → scheduled → pending → blocked → needs info
 *   → deferred → done → cancelled
 *
 * "Pending" (work done on my end, waiting for others) sits above blocked/needs
 * info: it's not actionable by me, but it's ahead of things I'm actively
 * stuck on. Done/cancelled only reach the ranking on surfaces that keep them
 * inline (e.g. subtasks); the main list peels them into the Closed section.
 */
const STATUS_RANK: Record<number, number> = {
    [TaskStatus.IN_PROGRESS]: 0,
    [TaskStatus.OPEN]: 1,
    [TaskStatus.SCHEDULED]: 2,
    [TaskStatus.PENDING]: 3,
    [TaskStatus.BLOCKED]: 4,
    [TaskStatus.NEEDS_INFO]: 5,
    [TaskStatus.DEFERRED]: 6,
    [TaskStatus.DONE]: 7,
    [TaskStatus.CANCELLED]: 8
};
/** Rank for the smart sort; unknown statuses sort as OPEN (a safe middle). */
export const statusRank = (status: number): number =>
    STATUS_RANK[status] ?? STATUS_RANK[TaskStatus.OPEN]!;

/** Done/cancelled — these never interleave in the main grouped list; they
 *  render in the separate "Closed" section (CompletedSection) instead. */
const CLOSED_STATUS_VALUES: number[] = [TaskStatus.DONE, TaskStatus.CANCELLED];
export const isClosedStatus = (status: number): boolean => CLOSED_STATUS_VALUES.includes(status);

export const compareSmart = (a: TaskRead, b: TaskRead): number => {
    // Status rank first (in progress → open → scheduled → pending → blocked →
    // needs info → deferred → done → cancelled), then priority + due date
    // within the same rank so every band is ordered by what's most pressing.
    const ra = statusRank(a.status ?? 0);
    const rb = statusRank(b.status ?? 0);
    if (ra !== rb) return ra - rb;
    const pa = a.priority ?? 0;
    const pb = b.priority ?? 0;
    if (pa !== pb) return pb - pa; // priority desc
    const da = a.due_date ?? '';
    const db = b.due_date ?? '';
    if (!!da !== !!db) return da ? -1 : 1; // due asc, nulls last
    if (da !== db) return da < db ? -1 : 1;
    return a.created_date.localeCompare(b.created_date);
};
