import { useState } from 'react';
import { useJournalEntry } from '../api/get-journal-entry';
import { useSaveJournalDay } from '../api/save-journal-day';
import {
    editsAfterSave,
    type JournalDayField,
    type JournalDayFields,
    unsavedEdits
} from '../utils/day-edits';

type UseJournalDayOptions = {
    profileId: number | null | undefined;
    /** The day, `YYYY-MM-DD`. */
    date: string;
    onSaved?: () => void;
    onSaveError: (error: Error) => void;
    /** Whether the cursor is in this field right now. */
    isWriting?: (field: JournalDayField) => boolean;
};

const NO_EDITS: JournalDayFields = {};
const dayKey = (profileId: number | null | undefined, date: string) => `${profileId}:${date}`;

/**
 * One day's journal entry with its unsaved edits. An edit stays on the day it
 * was made for until it is saved or discarded, even if the save fails or
 * another day is opened meanwhile.
 */
export const useJournalDay = ({
    profileId,
    date,
    onSaved,
    onSaveError,
    isWriting
}: UseJournalDayOptions) => {
    const query = useJournalEntry({ profileId, date });
    const [allEdits, setAllEdits] = useState<Record<string, JournalDayFields>>({});
    const key = dayKey(profileId, date);
    // Placeholder data is the previous day's. Undefined means "not loaded";
    // null is a day with nothing written.
    const stored = query.isPlaceholderData ? undefined : query.data;
    const edits = allEdits[key] ?? NO_EDITS;
    const unsaved = unsavedEdits(edits, stored);
    const ready = stored !== undefined;

    const mutation = useSaveJournalDay({
        mutationConfig: {
            // One at a time, so an older save cannot land after a newer one.
            scope: { id: 'journal' },
            onSuccess: (_entry, saved) => {
                const savedKey = dayKey(saved.profileId, saved.date);
                setAllEdits((all) => ({
                    ...all,
                    [savedKey]: editsAfterSave(all[savedKey] ?? {}, saved.changes, isWriting)
                }));
                onSaved?.();
            },
            onError: onSaveError
        }
    });

    const edit = (fields: JournalDayFields) =>
        setAllEdits((all) => ({ ...all, [key]: { ...all[key], ...fields } }));
    const discard = () => setAllEdits((all) => ({ ...all, [key]: {} }));
    const send = (changes: JournalDayFields) => {
        if (profileId != null && ready) mutation.mutate({ profileId, date, changes });
    };

    return {
        /** The day as it should be shown: what is stored, with the edits on top. */
        entry: { ...stored, ...edits } as JournalDayFields,
        /** False until this day has loaded; nothing may be edited before then. */
        ready,
        query,
        dirty: ready && Object.keys(unsaved).length > 0,
        isSaving: mutation.isPending,
        edit,
        discard,
        save: () => {
            if (!ready) return;
            if (Object.keys(unsaved).length > 0) send(unsaved);
            else if (Object.keys(edits).length > 0) discard();
        },
        /** Picks a quality word and saves straight away, with any other unsaved edits. */
        setQuality: (day_quality: string | null) => {
            if (!ready) return;
            edit({ day_quality });
            send({ ...unsaved, day_quality });
        }
    };
};
