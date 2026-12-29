import type { IntegrationConnectionRead, IntegrationConnectionUpdate } from '../../../api';
import { IntegrationsService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateIntegrations } from './query-keys';

type UpdateIntegrationConnectionInput = {
    connectionId: number;
    data: IntegrationConnectionUpdate;
};

export const updateIntegrationConnection = async ({
    connectionId,
    data
}: UpdateIntegrationConnectionInput): Promise<IntegrationConnectionRead> => {
    return await IntegrationsService.patchIntegrationConnectionIntegrationsConnectionIdPatch(
        connectionId,
        data
    );
};

export const useUpdateIntegrationConnection = defineMutationHook(
    updateIntegrationConnection,
    (queryClient) => {
        invalidateIntegrations(queryClient);
    }
);
