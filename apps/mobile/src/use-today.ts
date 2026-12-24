import {
    parseLocalDate,
    toLocalDateString
} from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

/** Local midnight today. Updates when the day changes while the app is open or in the background. */
export const useToday = (): Date => {
    const [day, setDay] = useState(() => toLocalDateString(new Date()));

    useEffect(() => {
        const check = () => setDay(toLocalDateString(new Date()));
        const timer = setInterval(check, 60_000);
        const subscription = AppState.addEventListener('change', check);
        return () => {
            clearInterval(timer);
            subscription.remove();
        };
    }, []);

    return useMemo(() => parseLocalDate(day), [day]);
};
