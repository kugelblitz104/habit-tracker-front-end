/**
 * The page to go back to after signing in. Kept in the router's state rather
 * than the URL, so a link can't choose where a sign-in ends up.
 */
export type LoginReturnState = { returnTo: string };

export const returnPath = (state: unknown): string => {
    const returnTo = (state as Partial<LoginReturnState> | null)?.returnTo;
    return typeof returnTo === 'string' ? returnTo : '/';
};
