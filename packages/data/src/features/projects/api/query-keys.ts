import type { QueryClient } from '@tanstack/react-query';

type Id = number | null | undefined;

/**
 * Query keys for the projects feature. `lists`/`details` stay the 1-element
 * `['projects']`/`['project']` tuples — prefix matches over every filtered
 * list and every single-project detail query, not one specific query.
 */
export const projectKeys = {
    lists: () => ['projects'] as const,
    details: () => ['project'] as const,
    forProfile: (profileId: Id) => ['projects', { profileId }] as const,
    list: (profileId: Id, includeArchived: boolean) =>
        ['projects', { profileId, includeArchived }] as const,
    detail: (projectId: Id) => ['project', { projectId }] as const,
    bySlug: (slug: string | null | undefined, profileId: Id) =>
        ['project-by-slug', { slug, profileId }] as const
};

export const invalidateProjects = (queryClient: QueryClient) => {
    queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    queryClient.invalidateQueries({ queryKey: projectKeys.details() });
};
