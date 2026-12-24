import type { CalendarConnectionRead, CalendarConnectionUpdate } from '../../../api';
import { CalendarConnectionsService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateCalendar } from './query-keys';

export type UpdateCalendarConnectionInput = {
    connectionId: number;
    data: CalendarConnectionUpdate;
};

export const updateCalendarConnection = async ({
    connectionId,
    data
}: UpdateCalendarConnectionInput): Promise<CalendarConnectionRead> => {
    return await CalendarConnectionsService.patchCalendarConnectionCalendarConnectionsConnectionIdPatch(
        connectionId,
        data
    );
};

export const useUpdateCalendarConnection = defineMutationHook(
    updateCalendarConnection,
    (queryClient) => {
        invalidateCalendar(queryClient);
    }
);
