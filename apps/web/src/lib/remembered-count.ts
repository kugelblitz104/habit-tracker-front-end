/** Rows the skeleton paints when this profile has no remembered count yet. */
export const DEFAULT_SKELETON_ROWS = 5;

/** A stored value above this paints an absurdly tall skeleton, so cap it. */
const MAX_SKELETON_ROWS = 25;

/**
 * How many rows a profile's list had last time it loaded, kept in localStorage.
 *
 * The count barely changes between visits, so it is a better skeleton row count
 * than a fixed guess: the placeholder comes out the height the real list will
 * be, and nothing shifts when the rows arrive.
 *
 * Wrapped because localStorage throws in a private window or with site data
 * blocked, and a skeleton is never worth an exception. Safe during render: the
 * app is SPA-only, so there is no server pass to disagree with.
 */
export const rememberedCount = (keyPrefix: string) => {
    // Follows the active_profile localStorage key naming (see auth-context.tsx).
    const storageKey = (profileId: number) => `${keyPrefix}_${profileId}`;

    return {
        read: (profileId: number | null | undefined): number => {
            if (!profileId) return DEFAULT_SKELETON_ROWS;
            try {
                const stored = Number(localStorage.getItem(storageKey(profileId)));
                if (!Number.isInteger(stored) || stored < 1) return DEFAULT_SKELETON_ROWS;
                return Math.min(stored, MAX_SKELETON_ROWS);
            } catch {
                return DEFAULT_SKELETON_ROWS;
            }
        },
        /** Zero is not stored: an empty list has no rows for a skeleton to size. */
        remember: (profileId: number | null | undefined, count: number): void => {
            if (!profileId || !Number.isInteger(count) || count < 1) return;
            try {
                localStorage.setItem(storageKey(profileId), String(count));
            } catch {
                // Private window or quota. The skeleton falls back to its default.
            }
        }
    };
};
