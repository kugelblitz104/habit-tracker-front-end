import type { QueryClient } from '@tanstack/react-query';

/** Query keys for the profiles feature. */
export const profileKeys = {
    list: () => ['profiles'] as const,
    detail: (profileId: number | null | undefined) => ['profile', { profileId }] as const
};

export const invalidateProfiles = (queryClient: QueryClient) =>
    queryClient.invalidateQueries({ queryKey: profileKeys.list() });
