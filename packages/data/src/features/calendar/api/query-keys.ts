import type { QueryClient } from '@tanstack/react-query';

/** Query keys for the calendar feature. */
export const calendarKeys = {
    connections: (profileId: number | null | undefined) =>
        ['calendar-connections', { profileId }] as const,
    events: (params: Record<string, unknown>) => ['calendar-events', params] as const
};

/** After a connection changes: the events come from the connections. */
export const invalidateCalendar = (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: ['calendar-connections'] });
    queryClient.invalidateQueries({ queryKey: ['calendar-events'] });
};
