import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, JournalService, type JournalEntryRead } from '../../../api';
import type { ApiRequestOptions } from '../../../api/core/ApiRequestOptions';
import { saveJournalDay } from './save-journal-day';

const date = '2026-09-14';
const failWith = (status: number) =>
    vi
        .spyOn(JournalService, 'readJournalEntryJournalEntryDateGet')
        .mockRejectedValue(
            new ApiError(
                {} as ApiRequestOptions,
                { url: '/journal', ok: false, status, statusText: 'Error', body: null },
                'Request failed'
            )
        );
const spyOnPut = () =>
    vi
        .spyOn(JournalService, 'upsertJournalEntryJournalEntryDatePut')
        .mockResolvedValue({} as JournalEntryRead);

afterEach(() => {
    vi.restoreAllMocks();
});

describe('saveJournalDay', () => {
    it('puts the edits on top of the day the server has now', async () => {
        vi.spyOn(JournalService, 'readJournalEntryJournalEntryDateGet').mockResolvedValue({
            body: 'Written on the phone',
            gratitude: 'Tea',
            day_quality: 'good'
        } as JournalEntryRead);
        const put = spyOnPut();

        await saveJournalDay({
            profileId: 1,
            date,
            changes: { gratitude: ' ', day_quality: 'great' }
        });

        expect(put).toHaveBeenCalledWith(date, {
            profile_id: 1,
            body: 'Written on the phone',
            gratitude: null,
            day_quality: 'great'
        });
    });

    it('creates a day that has no entry yet', async () => {
        failWith(404);
        const put = spyOnPut();

        await saveJournalDay({ profileId: 1, date, changes: { body: 'First words ' } });

        expect(put).toHaveBeenCalledWith(date, {
            profile_id: 1,
            body: 'First words',
            gratitude: null,
            day_quality: null
        });
    });

    it('saves nothing when the day cannot be read', async () => {
        failWith(500);
        const put = spyOnPut();

        await expect(
            saveJournalDay({ profileId: 1, date, changes: { body: 'Words' } })
        ).rejects.toThrow();
        expect(put).not.toHaveBeenCalled();
    });
});
