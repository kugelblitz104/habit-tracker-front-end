import type { QueryClient } from '@tanstack/react-query';

/** Query keys for the connected apps feature. */
export const connectedAppKeys = {
    list: () => ['connected-apps'] as const,
    request: (requestId: string | null) => ['app-request', { requestId }] as const
};

export const invalidateConnectedApps = (queryClient: QueryClient) =>
    queryClient.invalidateQueries({ queryKey: connectedAppKeys.list() });
