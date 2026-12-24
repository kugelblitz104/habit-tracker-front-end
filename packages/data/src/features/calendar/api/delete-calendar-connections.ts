import { CalendarConnectionsService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateCalendar } from './query-keys';

export const deleteCalendarConnection = async (connectionId: number): Promise<unknown> => {
    return await CalendarConnectionsService.deleteCalendarConnectionCalendarConnectionsConnectionIdDelete(
        connectionId
    );
};

export const useDeleteCalendarConnection = defineMutationHook(
    deleteCalendarConnection,
    (queryClient) => {
        // Connection scope is unknown from the id alone; refresh everything.
        invalidateCalendar(queryClient);
    }
);
