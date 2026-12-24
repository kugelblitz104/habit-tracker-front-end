import type { CountdownRead } from '@kugelblitz104/habit-tracker-data/api';
import { CARD_SURFACE_STYLE } from '@/components/ui/surface-styles';
import { cardAccent, groupColor } from '@/features/countdowns/utils/countdown-colors';
import {
    countdownHero,
    occurrenceLabel,
    repeatLabel,
    type Countdown
} from '@kugelblitz104/habit-tracker-data/features/countdowns/utils/countdown';
import {
    formatCompactTime,
    formatShortDate
} from '@kugelblitz104/habit-tracker-data/features/tasks/utils/task-format';
import { parseLocalDate, parseServerDate } from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { ExternalLink, Repeat } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

type CountdownCardProps = {
    countdown: CountdownRead;
    calc: Countdown;
    now: Date;
    /** When set, the whole card links here (Today: task or /countdown). */
    to?: string;
    linkState?: unknown;
    /** Action controls rendered top-right (e.g. edit/delete on the page). */
    actions?: ReactNode;
    /** The countdown's group colour, which drives the left border. */
    categoryColor?: string;
    /** The countdown's group name, shown in the meta line when set. */
    categoryName?: string;
    /** The user just created this one: fade in and wash once. */
    fresh?: boolean;
};

/**
 * Countdown card with the days-remaining number as the hero — large and up
 * front — over the title + meta (date, category, recurrence, optional Nth
 * occurrence). The hero color reflects urgency; the left border reflects the
 * countdown's group color.
 */
export const CountdownCard = ({
    countdown,
    calc,
    now,
    to,
    linkState,
    actions,
    categoryColor,
    categoryName,
    fresh = false
}: CountdownCardProps) => {
    const hero = countdownHero(calc);
    const heroColor = groupColor(calc.group);
    const accent = cardAccent(categoryColor);
    const nth = countdown.show_occurrence
        ? occurrenceLabel(countdown.target_date, countdown.repeat, now)
        : null;
    const rep = repeatLabel(countdown.repeat, countdown.target_date);
    const time = formatCompactTime(countdown.target_time);
    const dateLabel = formatShortDate(parseLocalDate(countdown.target_date));

    const body = (
        <>
            <div className='flex items-baseline gap-1.5'>
                <span
                    className='font-display text-[34px] font-bold leading-none tabular-nums'
                    style={{ color: heroColor }}
                >
                    {hero.value}
                </span>
                {hero.unit && (
                    <span className='font-mono text-label uppercase tracking-[0.08em] text-text-faint'>
                        {hero.unit}
                    </span>
                )}
            </div>
            <div className='mt-2.5 flex items-center gap-1.5'>
                <span className='min-w-0 truncate font-display text-body text-text-secondary'>
                    {countdown.title}
                </span>
                {nth && (
                    <span
                        className='shrink-0 rounded-chip px-1.5 py-0.5 font-mono text-label font-semibold'
                        style={{ color: heroColor, backgroundColor: 'rgba(255,255,255,.06)' }}
                    >
                        {nth}
                    </span>
                )}
                {countdown.task_id != null && !to && (
                    <Link
                        to={`/tasks/${countdown.task_id}`}
                        state={{ from: '/countdown' }}
                        aria-label='Open linked task'
                        title='Open linked task'
                        className='hit-target inline-flex shrink-0 items-center justify-center text-text-faint transition-colors hover:text-text-secondary'
                    >
                        <ExternalLink size={12} />
                    </Link>
                )}
            </div>
            <div className='mt-1 flex flex-wrap items-center gap-x-2 font-mono text-label text-text-faint'>
                <span>
                    {dateLabel}
                    {time ? ` · ${time}` : ''}
                </span>
                {categoryName && <span>· {categoryName}</span>}
                {countdown.archived_date && (
                    <span>
                        · Archived {formatShortDate(parseServerDate(countdown.archived_date))}
                    </span>
                )}
                {rep && (
                    <span className='inline-flex items-center gap-0.5'>
                        · <Repeat size={10} /> {rep}
                    </span>
                )}
            </div>
        </>
    );

    const className = `relative flex min-w-0 flex-col rounded-card border p-4 ${
        fresh
            ? 'motion-safe:animate-wash motion-safe:transition-opacity duration-[280ms] ease-settle motion-safe:starting:opacity-0'
            : ''
    }`;
    const style: React.CSSProperties = {
        ...CARD_SURFACE_STYLE,
        borderLeft: `3px solid ${accent}`
    };

    if (to) {
        return (
            <Link to={to} state={linkState} className={className} style={style}>
                {body}
            </Link>
        );
    }
    return (
        <div className={className} style={style}>
            {body}
            {actions}
        </div>
    );
};
