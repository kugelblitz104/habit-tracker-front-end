import { weekdayColumns } from '@kugelblitz104/habit-tracker-data/features/habits/utils/weekday-mask';
import { DetailPanel } from './detail-panel';

type WeekdayChartProps = {
    /**
     * Length-7 completion rates (0.0–1.0) indexed by Python weekday
     * (0 = Monday … 6 = Sunday), exactly as the server returns them.
     */
    rates?: number[];
    /** Profile preference: columns render Monday-first (default) or Sunday-first. */
    weekStartMonday?: boolean;
};

export const WeekdayChart = ({ rates, weekStartMonday = true }: WeekdayChartProps) => {
    // Each column carries the Python weekday (`py`) it reads from `rates`.
    const display = weekdayColumns(weekStartMonday);
    const safeRates = rates && rates.length === 7 ? rates : new Array(7).fill(0);
    const maxRate = Math.max(...safeRates, 0);
    // A day is "strong" (accent) when it clears half of the best weekday; below
    // that it reads as a weak spot in a muted blue.
    const strongThreshold = maxRate * 0.5;

    return (
        <DetailPanel title='By weekday'>
            <div className='mt-4 flex h-[92px] items-end gap-[9px]'>
                {display.map((col, i) => {
                    const rate = safeRates[col.py] ?? 0;
                    const isStrong = maxRate > 0 && rate >= strongThreshold;
                    return (
                        <div
                            key={i}
                            className='flex h-full flex-1 flex-col items-center justify-end gap-[7px]'
                        >
                            <div
                                className='w-full max-w-[24px] rounded-t-[4px]'
                                style={{
                                    height: `${Math.round(rate * 100)}%`,
                                    minHeight: rate > 0 ? 3 : 0,
                                    background: isStrong
                                        ? 'var(--habit-detail-accent)'
                                        : 'var(--habit-detail-accent-soft)'
                                }}
                                title={`${Math.round(rate * 100)}%`}
                            />
                            <span
                                className='font-mono text-label'
                                style={{
                                    color: isStrong
                                        ? 'var(--color-habit-text)'
                                        : 'var(--color-habit-text-faint)'
                                }}
                            >
                                {col.label}
                            </span>
                        </div>
                    );
                })}
            </div>
        </DetailPanel>
    );
};
