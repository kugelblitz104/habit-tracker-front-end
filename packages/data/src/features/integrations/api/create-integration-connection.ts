import type { IntegrationConnectionCreate, IntegrationConnectionRead } from '../../../api';
import { IntegrationsService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateIntegrations } from './query-keys';

export const createIntegrationConnection = async (
    connection: IntegrationConnectionCreate
): Promise<IntegrationConnectionRead> => {
    return await IntegrationsService.createIntegrationConnectionIntegrationsPost(connection);
};

export const useCreateIntegrationConnection = defineMutationHook(
    createIntegrationConnection,
    (queryClient) => {
        invalidateIntegrations(queryClient);
    }
);
