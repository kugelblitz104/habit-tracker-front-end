import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** The current time, refreshed every minute and when the app comes back to the front. */
export const useNow = (): Date => {
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const tick = () => setNow(new Date());
        const timer = setInterval(tick, 60_000);
        const subscription = AppState.addEventListener('change', tick);
        return () => {
            clearInterval(timer);
            subscription.remove();
        };
    }, []);

    return now;
};
