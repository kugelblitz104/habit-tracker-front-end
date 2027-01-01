import type { JournalEntryCreate, JournalEntryRead } from '../../../api';
import { JournalService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { type JournalDayFields, trimmedOrNull } from '../utils/day-edits';
import { getJournalEntry } from './get-journal-entry';
import { invalidateJournal, journalKeys } from './query-keys';

export type SaveJournalDayInput = {
    profileId: number;
    /** The day, `YYYY-MM-DD`. */
    date: string;
    /** Only the fields that were edited; `null` clears one. */
    changes: JournalDayFields;
};

/**
 * Save the edited fields of one day.
 *
 * The endpoint replaces the whole day, so a field left out of the body is
 * cleared. The edits therefore go on top of the day as the server has it now,
 * not a cached copy that another device may have changed since.
 */
export const saveJournalDay = async ({
    profileId,
    date,
    changes
}: SaveJournalDayInput): Promise<JournalEntryRead> => {
    const day = { ...(await getJournalEntry(profileId, date)), ...changes };
    const data: JournalEntryCreate = {
        profile_id: profileId,
        body: trimmedOrNull(day.body),
        gratitude: trimmedOrNull(day.gratitude),
        day_quality: day.day_quality ?? null
    };
    return JournalService.upsertJournalEntryJournalEntryDatePut(date, data);
};

export const useSaveJournalDay = defineMutationHook(
    saveJournalDay,
    (queryClient, entry, { profileId, date }) => {
        queryClient.setQueryData(journalKeys.day(profileId, date), entry);
        invalidateJournal(queryClient);
    }
);
