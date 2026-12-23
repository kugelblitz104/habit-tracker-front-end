import type { JournalEntryRead } from '@kugelblitz104/habit-tracker-data/api';
import {
    getJournalEntry,
    useJournalEntry
} from '@kugelblitz104/habit-tracker-data/features/journal/api/get-journal-entry';
import {
    invalidateJournal,
    journalKeys
} from '@kugelblitz104/habit-tracker-data/features/journal/api/query-keys';
import { upsertJournalEntry } from '@kugelblitz104/habit-tracker-data/features/journal/api/upsert-journal-entry';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';

type DayFields = Pick<JournalEntryRead, 'body' | 'gratitude' | 'day_quality'>;
type Save = { profileId: number; date: string; draft: DayFields };

const trimmed = (value: string | null | undefined) => value?.trim() || null;
const dayKey = (profileId: number | null, date: string) => `${profileId}:${date}`;

/** The draft without the fields that match what is stored. */
const changes = (draft: DayFields | undefined, stored: DayFields | null | undefined): DayFields =>
    Object.fromEntries(
        Object.entries(draft ?? {}).filter(
            ([key, value]) => trimmed(value) !== trimmed(stored?.[key as keyof DayFields])
        )
    );

/**
 * One day's journal entry with its unsaved edits. Edits are saved when the day, tab or app is
 * left, and stay on the day they were made for until a save succeeds.
 */
export const useJournalDay = (profileId: number | null, date: string) => {
    const queryClient = useQueryClient();
    const query = useJournalEntry({ profileId, date });
    const [drafts, setDrafts] = useState<Record<string, DayFields>>({});
    const key = dayKey(profileId, date);
    const stored = query.isPlaceholderData ? undefined : query.data;
    const draft = drafts[key];
    const unsaved = changes(draft, stored);
    const dirty = stored !== undefined && Object.keys(unsaved).length > 0;

    const mutation = useMutation({
        // One at a time, so an older save cannot land after a newer one.
        scope: { id: 'journal' },
        mutationFn: async ({ profileId, date, draft }: Save) => {
            // The endpoint replaces the whole day, so edits go on top of its latest version
            // rather than a cached one another device may have changed since.
            const latest = await getJournalEntry(profileId, date);
            const day = { ...latest, ...draft };
            return upsertJournalEntry({
                date,
                data: {
                    profile_id: profileId,
                    body: trimmed(day.body),
                    gratitude: trimmed(day.gratitude),
                    day_quality: day.day_quality
                }
            });
        },
        onSuccess: (entry, saved) => {
            queryClient.setQueryData(journalKeys.day(saved.profileId, saved.date), entry);
            invalidateJournal(queryClient);
            const savedKey = dayKey(saved.profileId, saved.date);
            setDrafts((all) => ({
                ...all,
                // Keeps anything typed while the save was on its way.
                [savedKey]: Object.fromEntries(
                    Object.entries(all[savedKey] ?? {}).filter(
                        ([field, value]) => saved.draft[field as keyof DayFields] !== value
                    )
                )
            }));
        },
        onError: (error) => Alert.alert(apiErrorMessage(error, 'Failed to save the entry'))
    });

    const send = (fields: DayFields) => {
        if (profileId != null) mutation.mutate({ profileId, date, draft: fields });
    };
    const save = () => {
        if (dirty) send(unsaved);
    };

    const edit = (fields: DayFields) =>
        setDrafts((all) => ({ ...all, [key]: { ...all[key], ...fields } }));

    const saveRef = useRef(save);
    useEffect(() => {
        saveRef.current = save;
    });
    // Cleanups run before the effect above points the ref at the next day.
    useEffect(() => () => saveRef.current(), [key]);
    useFocusEffect(useCallback(() => () => saveRef.current(), []));

    const { refetch } = query;
    useFocusEffect(
        useCallback(() => {
            const subscription = AppState.addEventListener('change', (state) => {
                if (state === 'active') void refetch();
                else saveRef.current();
            });
            return () => subscription.remove();
        }, [refetch])
    );

    return {
        entry: { ...stored, ...draft },
        /** False until this day has loaded; nothing may be edited before then. */
        ready: stored !== undefined,
        error: query.error,
        refetch,
        status: mutation.isPending ? 'Saving…' : dirty ? 'Unsaved changes' : null,
        dirty,
        edit,
        save,
        setQuality: (day_quality: string | null) => {
            edit({ day_quality });
            send({ ...unsaved, day_quality });
        }
    };
};
