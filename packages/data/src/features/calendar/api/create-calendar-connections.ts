import type { CalendarConnectionCreate, CalendarConnectionRead } from '../../../api';
import { CalendarConnectionsService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateCalendar } from './query-keys';

export const createCalendarConnection = async (
    connection: CalendarConnectionCreate
): Promise<CalendarConnectionRead> => {
    return await CalendarConnectionsService.createCalendarConnectionCalendarConnectionsPost(
        connection
    );
};

export const useCreateCalendarConnection = defineMutationHook(
    createCalendarConnection,
    (queryClient) => {
        invalidateCalendar(queryClient);
    }
);
