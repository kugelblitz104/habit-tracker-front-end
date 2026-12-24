import { getHabit } from '@kugelblitz104/habit-tracker-data/features/habits/api/get-habits';
import { habitKeys } from '@kugelblitz104/habit-tracker-data/features/habits/api/query-keys';
import { useQuery } from '@tanstack/react-query';

export const useHabit = (habitId: number) =>
    useQuery({ queryKey: habitKeys.detail(habitId), queryFn: () => getHabit(habitId) });
