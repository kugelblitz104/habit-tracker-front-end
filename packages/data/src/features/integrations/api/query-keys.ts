import type { QueryClient } from '@tanstack/react-query';

/** Query keys for the integrations feature (profile-scoped list). */
export const integrationKeys = {
    all: ['integration-connections'] as const,
    list: (profileId: number | null | undefined) =>
        ['integration-connections', { profileId }] as const
};

export const invalidateIntegrations = (queryClient: QueryClient) =>
    queryClient.invalidateQueries({ queryKey: integrationKeys.all });
