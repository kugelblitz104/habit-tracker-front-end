import { useQuery } from '@tanstack/react-query';
import { ConnectedAppsService, type ConnectedAppRead } from '../../../api';
import { connectedAppKeys } from './query-keys';

export const getConnectedApps = async (): Promise<ConnectedAppRead[]> =>
    (await ConnectedAppsService.listConnectedAppsConnectedAppsGet()).connected_apps ?? [];

export const useConnectedApps = () =>
    useQuery({ queryKey: connectedAppKeys.list(), queryFn: getConnectedApps });
