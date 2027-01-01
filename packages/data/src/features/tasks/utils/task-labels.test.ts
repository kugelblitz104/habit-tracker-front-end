import { describe, expect, it } from 'vitest';
import { ACTIVE_TASK_BANDS, TaskStatus } from '../../../types/types';
import { BAND_LABELS, STATUS_LABELS, STATUS_ORDER } from './task-labels';

describe('task labels', () => {
    it('offers every status exactly once', () => {
        const all = Object.values(TaskStatus).filter((value) => typeof value === 'number');
        expect([...STATUS_ORDER].sort()).toEqual([...all].sort());
    });

    it('has a distinct label for every status and active band', () => {
        expect(new Set(STATUS_ORDER.map((status) => STATUS_LABELS[status])).size).toBe(
            STATUS_ORDER.length
        );
        expect(Object.keys(BAND_LABELS)).toEqual(ACTIVE_TASK_BANDS);
    });
});
