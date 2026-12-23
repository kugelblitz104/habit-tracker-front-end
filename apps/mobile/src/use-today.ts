import {
    parseLocalDate,
    toLocalDateString
} from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { useMemo } from 'react';
import { useNow } from './use-now';

/** Local midnight today, the same Date until the day changes. */
export const useToday = (): Date => {
    const day = toLocalDateString(useNow());
    return useMemo(() => parseLocalDate(day), [day]);
};
