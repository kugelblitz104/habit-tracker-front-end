/**
 * The id of the item an `@name` token means: an exact case-insensitive match,
 * else a unique prefix match (so "@mark" finds "Marketing"), else null.
 */
export const matchByName = (items: { id: number; name: string }[], name: string): number | null => {
    const lower = name.toLowerCase();
    const exact = items.find((item) => item.name.toLowerCase() === lower);
    if (exact) return exact.id;
    const prefix = items.filter((item) => item.name.toLowerCase().startsWith(lower));
    return prefix.length === 1 ? prefix[0]!.id : null;
};
