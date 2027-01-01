import { useQuery } from '@tanstack/react-query';
import { ConnectedAppsService } from '../../../api';
import { connectedAppKeys } from './query-keys';

/** An app's request to connect, for the approval page. */
export const useAppRequest = (requestId: string | null) =>
    useQuery({
        queryKey: connectedAppKeys.request(requestId),
        queryFn: () =>
            ConnectedAppsService.readAppRequestConnectedAppsRequestsRequestIdGet(requestId!),
        enabled: !!requestId
    });
