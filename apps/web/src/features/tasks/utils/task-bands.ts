import type { TaskBand } from '@kugelblitz104/habit-tracker-data/types/types';

/**
 * The last `n` rows of a list should open their status/context menus upward so
 * the popover never covers the section below. Returns the index at which
 * "upward" starts — rows from here to the end open upward.
 */
export const upwardFrom = (count: number): number => Math.max(count - 2, 0);

/**
 * Row prominence per band. Band, not priority, drives the type scale: band is
 * the composite of importance (priority) and urgency (date), so a low-priority
 * task due tomorrow still reads loud. Priority has its own always-legible
 * column of bars plus a text label, independent of this.
 */
export type BandTier = {
    /** Title size, weight and colour. */
    title: string;
    /** Line 2 colour. */
    meta: string;
    /** Row vertical padding. */
    padY: string;
    /**
     * Box the checkbox and status control are centred in. Its height is line 1's
     * line box (`title`'s font size at Tailwind's `leading-snug`, 1.375), so the
     * control centres on the TITLE rather than on the row. A fixed nudge cannot
     * do this: it has to be right whether or not `TaskRowMeta` renders a second
     * line, and the row's height differs between those two cases.
     */
    controlBox: string;
    /**
     * The 3px left rail's fill. Whenever gets none, so the rail reads as
     * "this band is above the floor" rather than as decoration on every row.
     */
    rail: string;
    /** Resting row background. Only Now carries a wash. */
    wash: string;
    /**
     * Left padding that lines the expanded notes / subtask panels up with the
     * title rather than the card edge. Tracks the row's own `pl` (10) +
     * `CONTROL_SIZE[band]` + gap (10), so it has to move when either does. The
     * rail is a border on the block above, so it is already excluded.
     */
    panelIndent: string;
};

export const BAND_TIER: Record<Exclude<TaskBand, 'hidden'>, BandTier> = {
    now: {
        title: 'text-[16px] font-semibold text-text-primary',
        meta: 'text-text-secondary-soft',
        padY: 'py-[12px]',
        controlBox: 'flex h-[22px] items-center',
        rail: 'var(--rail-now)',
        wash: 'var(--surface-row-now)',
        panelIndent: 'pl-[44px]'
    },
    soon: {
        title: 'text-lead font-medium text-text-secondary',
        meta: 'text-text-secondary-soft',
        padY: 'py-[9px]',
        controlBox: 'flex h-[20.625px] items-center',
        rail: 'var(--rail-soon)',
        wash: 'transparent',
        panelIndent: 'pl-[40px]'
    },
    whenever: {
        title: 'text-body font-normal text-text-secondary-soft',
        meta: 'text-text-muted',
        padY: 'py-[8px]',
        controlBox: 'flex h-[19.25px] items-center',
        rail: 'transparent',
        wash: 'transparent',
        panelIndent: 'pl-[38px]'
    }
};
