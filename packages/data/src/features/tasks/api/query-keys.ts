import type { QueryClient } from '@tanstack/react-query';

type Id = number | null | undefined;

/**
 * Query keys for the tasks feature. `lists` must stay the 1-element
 * `['tasks']` tuple — it's a prefix match over every `['tasks', {...}]`
 * filtered list variant, not a specific one. `forProfile` is the same for one
 * profile: TanStack matches object keys partially.
 */
export const taskKeys = {
    lists: () => ['tasks'] as const,
    forProfile: (profileId: Id) => ['tasks', { profileId }] as const,
    list: (filters: { profileId: Id } & Record<string, unknown>) => ['tasks', filters] as const,
    details: () => ['task'] as const,
    detail: (taskId: Id) => ['task', { taskId }] as const,
    bySlug: (slug: string | null | undefined, profileId: Id) =>
        ['task-by-slug', { slug, profileId }] as const
};

export const invalidateTasks = (queryClient: QueryClient) =>
    queryClient.invalidateQueries({ queryKey: taskKeys.lists() });
