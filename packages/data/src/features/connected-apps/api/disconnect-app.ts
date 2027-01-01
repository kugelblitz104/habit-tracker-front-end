import { ConnectedAppsService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateConnectedApps } from './query-keys';

export const disconnectApp = async (connectionId: string): Promise<void> =>
    await ConnectedAppsService.disconnectAppConnectedAppsConnectionIdDelete(connectionId);

export const useDisconnectApp = defineMutationHook(disconnectApp, (queryClient) => {
    invalidateConnectedApps(queryClient);
});
