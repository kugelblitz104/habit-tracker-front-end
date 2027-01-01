import { describe, expect, it } from 'vitest';
import { parseDateToken, parseFlexibleDate, parseRelativeDate, toISODate } from './date-tokens';

// A Thursday, so weekday arithmetic has a known answer in both directions.
const NOW = new Date(2026, 7, 20, 15, 30);

describe('toISODate', () => {
    it('formats local Y-M-D with zero padding', () => {
        expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05');
    });
});

describe('parseRelativeDate', () => {
    it('resolves today and its abbreviation', () => {
        expect(parseRelativeDate('today', NOW)).toBe('2026-08-20');
        expect(parseRelativeDate('tod', NOW)).toBe('2026-08-20');
    });

    it('resolves tomorrow and its abbreviation', () => {
        expect(parseRelativeDate('tomorrow', NOW)).toBe('2026-08-21');
        expect(parseRelativeDate('tom', NOW)).toBe('2026-08-21');
    });

    it('resolves +Nd day offsets', () => {
        expect(parseRelativeDate('+3d', NOW)).toBe('2026-08-23');
        expect(parseRelativeDate('+0d', NOW)).toBe('2026-08-20');
    });

    it('resolves the next occurrence of a weekday', () => {
        expect(parseRelativeDate('fri', NOW)).toBe('2026-08-21');
        expect(parseRelativeDate('friday', NOW)).toBe('2026-08-21');
        expect(parseRelativeDate('mon', NOW)).toBe('2026-08-24');
    });

    it('treats a weekday matching today as next week, never today', () => {
        expect(parseRelativeDate('thu', NOW)).toBe('2026-08-27');
    });

    it('is case insensitive', () => {
        expect(parseRelativeDate('FRI', NOW)).toBe('2026-08-21');
    });

    it('returns null for anything else', () => {
        expect(parseRelativeDate('someday', NOW)).toBeNull();
        expect(parseRelativeDate('8-16', NOW)).toBeNull();
        expect(parseRelativeDate('+3', NOW)).toBeNull();
    });
});

describe('parseFlexibleDate', () => {
    it('accepts M-D and M/D', () => {
        expect(parseFlexibleDate('8-25', NOW)).toBe('2026-08-25');
        expect(parseFlexibleDate('8/25', NOW)).toBe('2026-08-25');
    });

    it('rolls a yearless date that has passed into next year', () => {
        expect(parseFlexibleDate('1-3', new Date(2026, 11, 28))).toBe('2027-01-03');
        expect(parseFlexibleDate('8-19', NOW)).toBe('2027-08-19');
    });

    it('keeps a yearless date matching today as today', () => {
        expect(parseFlexibleDate('8-20', NOW)).toBe('2026-08-20');
    });

    it('resolves a yearless leap day to the next leap year', () => {
        expect(parseFlexibleDate('2-29', NOW)).toBe('2028-02-29');
    });

    it('keeps an explicit year, even in the past', () => {
        expect(parseFlexibleDate('1-3-2026', NOW)).toBe('2026-01-03');
        expect(parseFlexibleDate('2-29-2026', NOW)).toBeNull();
    });

    it('maps a two-digit year to 2000+YY', () => {
        expect(parseFlexibleDate('8-16-27', NOW)).toBe('2027-08-16');
    });

    it('accepts an explicit four-digit year', () => {
        expect(parseFlexibleDate('12-25-2026', NOW)).toBe('2026-12-25');
    });

    it('rejects an impossible day of month', () => {
        expect(parseFlexibleDate('2-30', NOW)).toBeNull();
        expect(parseFlexibleDate('4-31', NOW)).toBeNull();
    });

    it('rejects an out-of-range month or day', () => {
        expect(parseFlexibleDate('13-1', NOW)).toBeNull();
        expect(parseFlexibleDate('1-0', NOW)).toBeNull();
    });

    it('rejects malformed shapes', () => {
        expect(parseFlexibleDate('8', NOW)).toBeNull();
        expect(parseFlexibleDate('1-2-3-4', NOW)).toBeNull();
        expect(parseFlexibleDate('8-', NOW)).toBeNull();
        expect(parseFlexibleDate('a-b', NOW)).toBeNull();
    });
});

describe('parseDateToken', () => {
    it('tries the relative form first, then the numeric one', () => {
        expect(parseDateToken('tom', NOW)).toBe('2026-08-21');
        expect(parseDateToken('8-25', NOW)).toBe('2026-08-25');
    });

    it('resolves a yearless numeric date to its next occurrence', () => {
        expect(parseDateToken('1-2', NOW)).toBe('2027-01-02');
    });

    it('returns null when neither form matches', () => {
        expect(parseDateToken('well-being', NOW)).toBeNull();
    });
});
