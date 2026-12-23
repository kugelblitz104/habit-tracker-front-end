import { CARD_SURFACE_STYLE } from '@/components/ui/surface-styles';
import { Input } from '@/components/ui/forms/input';
import { useAuth } from '@/lib/auth-context';
import { Square, Timer } from 'lucide-react';
import { Link } from 'react-router';
import { useActiveTimeEntry } from '@kugelblitz104/habit-tracker-data/features/time-entries/api/get-time-entries';
import { useEditableEntryLabel } from '../hooks/use-editable-entry-label';
import { useElapsedSeconds } from '../hooks/use-elapsed-seconds';
import { useEntryContextName } from '@kugelblitz104/habit-tracker-data/features/time-entries/hooks/use-entry-context-name';
import { useStopActiveTimer } from '../hooks/use-stop-active-timer';
import { formatClock } from '@kugelblitz104/habit-tracker-data/features/time-entries/utils/format-duration';

/**
 * Compact active-timer indicator for the Today surface: shows the running
 * timer's live elapsed + attached task with a Stop control, or a slim link to
 * the timer screen when nothing is running. Reads the same cached active-entry
 * query the timer page uses, so the two stay in sync.
 */
export const ActiveTimerPanel = () => {
    const { activeProfileId } = useAuth();
    const profileId = activeProfileId ?? undefined;

    const activeQuery = useActiveTimeEntry({ profileId });
    const active = activeQuery.data ?? null;
    const elapsed = useElapsedSeconds(active?.started_at, !!active);

    // Editable label for the running entry.
    const {
        draft: labelDraft,
        setDraft: setLabelDraft,
        commit: commitLabel
    } = useEditableEntryLabel(active);

    // What the running timer is attached to (task, adhoc project).
    const contextNameFor = useEntryContextName({ profileId, includeProjects: true });
    const context = active ? contextNameFor(active) : null;

    const { handleStop, isPending: isStopping } = useStopActiveTimer(active);

    return (
        <section className='mb-[30px]'>
            <div className='mb-2.5 flex items-center gap-2'>
                <h2 className='font-mono text-meta uppercase tracking-[0.16em] text-habit-label'>
                    Timer
                </h2>
                {active && (
                    <span
                        aria-hidden='true'
                        className='size-2 rounded-full bg-now-accent motion-safe:animate-breathe'
                    />
                )}
            </div>

            {active ? (
                <div
                    className='flex items-center justify-between gap-3 rounded-card border px-4 py-3'
                    style={{
                        backgroundColor: 'var(--surface-card-bg)',
                        borderColor: 'var(--color-now-accent)'
                    }}
                >
                    <div className='flex min-w-0 items-center gap-3'>
                        <span
                            className='inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full'
                            style={{ backgroundColor: 'rgba(255,255,255,.05)' }}
                        >
                            <Timer size={16} style={{ color: 'var(--color-now-accent)' }} />
                        </span>
                        <div className='min-w-0'>
                            {/* px-2.5 to match the input padding */}
                            <div className='font-mono text-[17px] px-2.5 font-semibold tabular-nums text-text-primary'>
                                {formatClock(elapsed)}
                            </div>
                            <div className='mt-0.5 flex min-w-0 items-center gap-1.5'>
                                <Input
                                    type='text'
                                    value={labelDraft}
                                    onChange={(e) => setLabelDraft(e.target.value)}
                                    onBlur={commitLabel}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') e.currentTarget.blur();
                                    }}
                                    placeholder='Add a label…'
                                    aria-label='Timer label'
                                    className='min-w-0 flex-1'
                                    style={{
                                        backgroundColor: 'transparent',
                                        borderColor: 'transparent'
                                    }}
                                />
                                {context && (
                                    <span className='shrink-0 truncate font-mono text-label text-text-faint'>
                                        · {context}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className='flex shrink-0 items-center gap-2'>
                        <button
                            type='button'
                            onClick={handleStop}
                            disabled={isStopping}
                            className='inline-flex min-h-[30px] items-center gap-1.5 rounded-button border px-3 py-1.5 font-display text-meta font-semibold transition-colors pointer-coarse:min-h-[44px] hover:brightness-125 disabled:opacity-50'
                            style={{
                                borderColor: 'var(--danger-border)',
                                color: 'var(--color-danger)'
                            }}
                        >
                            <Square size={13} fill='currentColor' />
                            Stop
                        </button>
                        <Link
                            to='/timer'
                            className='inline-flex min-h-[30px] items-center rounded-button px-3 py-1.5 font-display text-meta text-text-muted transition-colors pointer-coarse:min-h-[44px] hover:text-text-secondary'
                        >
                            Open
                        </Link>
                    </div>
                </div>
            ) : (
                <Link
                    to='/timer'
                    className='flex items-center gap-2 rounded-card border px-4 py-3 font-mono text-meta text-text-faint transition-colors hover:text-text-muted'
                    style={CARD_SURFACE_STYLE}
                >
                    <Timer size={14} />
                    No timer running — start one
                </Link>
            )}
        </section>
    );
};
