/** "4× / week" style frequency label for a habit's detail header. */
export const frequencyMeta = (frequency: number, range: number): string => {
    if (frequency === range) return 'daily';
    const unit =
        range === 7 ? 'week' : range === 30 ? 'month' : range === 365 ? 'year' : `${range}d`;
    return `${frequency}× / ${unit}`;
};
