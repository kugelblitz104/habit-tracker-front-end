import { useJournalDay as useSharedJournalDay } from '@kugelblitz104/habit-tracker-data/features/journal/hooks/use-journal-day';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { Alert, AppState } from 'react-native';

/** One day's journal entry. Edits are saved when the day, tab or app is left. */
export const useJournalDay = (profileId: number | null, date: string) => {
    const { query, isSaving, ...day } = useSharedJournalDay({
        profileId,
        date,
        onSaveError: (error) => Alert.alert(apiErrorMessage(error, 'Failed to save the entry'))
    });
    const { save, dirty } = day;

    const saveRef = useRef(save);
    useEffect(() => {
        saveRef.current = save;
    });
    // Cleanups run before the effect above points the ref at the next day.
    useEffect(() => () => saveRef.current(), [profileId, date]);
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
        ...day,
        error: query.error,
        refetch,
        status: isSaving ? 'Saving…' : dirty ? 'Unsaved changes' : null
    };
};
