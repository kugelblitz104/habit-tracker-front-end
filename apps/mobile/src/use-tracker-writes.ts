import { getHabitKpis } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habit-kpis';
import { invalidateHabitTrackers } from '@kugelblitz104/habit-tracker-data/features/trackers/api/query-keys';
import { useTrackerMutations } from '@kugelblitz104/habit-tracker-data/features/trackers/hooks/use-tracker-mutations';
import { reconcileHabitKpis } from '@kugelblitz104/habit-tracker-data/features/trackers/utils/habit-kpi-cache';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';

/** Tracker create/update that refreshes the habit's stats, and alerts on failure. */
export const useTrackerWrites = () => {
    const queryClient = useQueryClient();
    return useTrackerMutations({
        onSuccess: (data) => {
            invalidateHabitTrackers(queryClient, data.habit_id);
            void reconcileHabitKpis(queryClient, data.habit_id, getHabitKpis);
        },
        onError: () => Alert.alert('Failed to update habit. Please try again.')
    });
};
