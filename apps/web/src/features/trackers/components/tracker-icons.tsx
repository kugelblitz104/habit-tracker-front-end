import { DisplayStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import { Check, ChevronsRight, Square } from 'lucide-react';

/**
 * Hollow checkmark SVG component
 */
const HollowCheckmark = ({ className }: { className: string }) => (
    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' className={className}>
        {/* Larger gray checkmark on bottom */}
        <path
            d='M20 6 9 17l-5-5'
            stroke='gray'
            strokeWidth='6'
            strokeLinecap='round'
            strokeLinejoin='round'
        />
        {/* Smaller background checkmark on top for hollow effect */}
        <path
            d='M20 6 9 17l-5-5'
            stroke='#1d293d'
            strokeWidth='1.5'
            strokeLinecap='round'
            strokeLinejoin='round'
        />
    </svg>
);

/**
 * Small corner indicator shown on a calendar/dashboard cell that carries a note.
 * A simple ~6px dot filled with the HABIT's own color (falling back to the theme
 * accent when no color is given). A thin dark outline ring keeps the pip visible
 * even on cells already filled with the same habit color (completed chips),
 * where a bare same-color dot would vanish.
 */
export const NotePip = ({ className, color }: { className: string; color?: string }) => (
    <span
        aria-hidden='true'
        className={`${className} pointer-events-none block h-1.5 w-1.5 rounded-full`}
        style={{
            background: color ?? 'var(--color-habit-accent)',
            boxShadow: '0 0 0 1.5px rgba(15, 20, 24, 0.85)'
        }}
    />
);

/**
 * Get the icon component for a tracker status
 * @param status - The tracker status
 * @param className - Optional CSS class for the icon
 * @param habitColor - Optional habit color to use for completed/auto-skipped states
 * @param animate - Draw the check in and pop it (COMPLETED only)
 */
export const getTrackerIcon = (status: DisplayStatus, habitColor?: string, animate = false) => {
    const iconClass = 'w-5 h-5';

    switch (status) {
        case DisplayStatus.COMPLETED:
            return (
                <Check
                    className={`${iconClass} ${animate ? 'motion-safe:animate-pop motion-safe:[&_path]:animate-draw' : ''}`}
                    color={habitColor || 'green'}
                    strokeWidth={3}
                />
            );
        case DisplayStatus.SKIPPED:
            // Dashed container establishes the shared "dashed = skipped" language
            // used on the calendar, keeping it clearly distinct from the plain
            // Square of an incomplete day.
            return (
                <span className='flex h-5 w-5 items-center justify-center rounded-[5px] border border-dashed border-[var(--color-habit-label)]'>
                    <ChevronsRight
                        className='h-3.5 w-3.5'
                        color='var(--color-habit-label)'
                        strokeWidth={2.5}
                    />
                </span>
            );
        case DisplayStatus.AUTO_SKIPPED:
            return <HollowCheckmark className={iconClass} />;
        case DisplayStatus.NOT_COMPLETED:
        default:
            return <Square className={iconClass} color='white' strokeWidth={1} />;
    }
};
