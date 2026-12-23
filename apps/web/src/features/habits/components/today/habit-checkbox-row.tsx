import type { HabitRead } from '@kugelblitz104/habit-tracker-data/api';
import { legibleOnDark } from '@/components/ui/label';
import { getFrequencyString } from '@kugelblitz104/habit-tracker-data/features/habits/utils/frequency-label';
import { useTrackerToggle } from '@/features/trackers/hooks/use-tracker-toggle';
import { DisplayStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { Check, ChevronsRight } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { habitDetailPath } from '@/lib/entity-ref';

type HabitCheckboxRowProps = {
    habit: HabitRead;
    onStatusChange: (habitId: number, status: DisplayStatus) => void;
    /** Wide (lg/xl) master-detail: provided only when the side pane is available.
     *  When set, clicking the name opens the pane instead of navigating; when
     *  undefined the Link navigates to the full-page detail route as before. */
    onSelectHabit?: (habitId: number) => void;
};

/**
 * One compact habit row for the Today panel: a checkbox reflecting today's
 * status, the habit name, and a right-aligned cadence tag. Clicking cycles the
 * status (not completed → completed → skipped → …) via the shared
 * `useTrackerToggle` hook.
 */
export const HabitCheckboxRow = ({
    habit,
    onStatusChange,
    onSelectHabit
}: HabitCheckboxRowProps) => {
    // Recomputed each render (not frozen at mount) so a session left open past
    // midnight resolves to the correct day. The date isn't part of any query key,
    // so a fresh object here is safe.
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const { status, toggle } = useTrackerToggle(habit, today);

    useEffect(() => {
        onStatusChange(habit.id, status);
    }, [habit.id, status, onStatusChange]);

    const isSkipped = status === DisplayStatus.SKIPPED;
    // Set by this row's own click, so a check that is already there on load
    // or arrives from a refetch never animates.
    const justToggled = useRef(false);

    const box = (() => {
        switch (status) {
            case DisplayStatus.COMPLETED:
                return {
                    style: {
                        backgroundColor: 'var(--habit-complete)',
                        borderColor: 'var(--habit-complete)'
                    },
                    icon: (
                        <Check
                            size={12}
                            style={{ color: 'var(--bg)' }}
                            strokeWidth={3}
                            className={
                                justToggled.current
                                    ? 'motion-safe:animate-pop motion-safe:[&_path]:animate-draw'
                                    : undefined
                            }
                        />
                    )
                };
            case DisplayStatus.AUTO_SKIPPED:
                return {
                    style: {
                        backgroundColor: 'var(--habit-auto-fill)',
                        borderColor: 'var(--habit-auto-border)'
                    },
                    icon: (
                        <Check
                            size={12}
                            style={{ color: 'var(--habit-complete)' }}
                            strokeWidth={2}
                        />
                    )
                };
            case DisplayStatus.SKIPPED:
                return {
                    style: {
                        backgroundColor: 'transparent',
                        borderColor: 'var(--habit-skipped)'
                    },
                    icon: (
                        <ChevronsRight
                            size={12}
                            style={{ color: 'var(--habit-skipped)' }}
                            strokeWidth={2}
                        />
                    )
                };
            case DisplayStatus.NOT_COMPLETED:
            default:
                return {
                    style: {
                        backgroundColor: 'transparent',
                        borderColor: 'var(--habit-incomplete-border)'
                    },
                    icon: null
                };
        }
    })();

    return (
        <div className='flex w-full items-center gap-2.5 py-1'>
            {/* Status box — the ONLY toggle affordance. Kept separate from the name
                link so tapping the name navigates instead of cycling status. */}
            <button
                type='button'
                onClick={() => {
                    justToggled.current = true;
                    toggle();
                }}
                aria-label={`Toggle status for ${habit.name}`}
                // hit-target rather than a Button conversion: the status glyph's
                // 16px box and per-status colors live on the inner span, and a
                // Button variant's border/background chrome would visually grow
                // this isolated control on every row of the Today panel.
                className='hit-target shrink-0 outline-none focus-visible:opacity-80 motion-safe:active:[&>span]:scale-90'
            >
                <span
                    className='flex h-4 w-4 items-center justify-center rounded-[5px] border transition-[scale]'
                    style={box.style}
                >
                    {box.icon}
                </span>
            </button>
            <Link
                to={habitDetailPath(habit)}
                state={{ from: '/' }}
                // Its height is the line box of its own 13px label, and growing
                // it to 44 would set the height of every habit row on Today.
                data-target-exempt='inline'
                onClick={(e) => {
                    // Wide master-detail: open the side pane in place instead of
                    // navigating (mirrors habit-list-element). When the callback
                    // isn't provided (narrow), the Link navigates as before.
                    if (onSelectHabit) {
                        e.preventDefault();
                        onSelectHabit(habit.id);
                    }
                }}
                className={`flex min-h-[24px] min-w-0 flex-1 items-center truncate font-display text-body underline-offset-2 outline-none transition-opacity hover:underline focus-visible:underline ${
                    isSkipped ? 'line-through' : ''
                }`}
                style={{ color: legibleOnDark(habit.color) }}
            >
                {habit.name}
            </Link>
            <span className='shrink-0 font-mono text-label text-text-faint'>
                {getFrequencyString(habit.frequency, habit.range)}
            </span>
        </div>
    );
};
