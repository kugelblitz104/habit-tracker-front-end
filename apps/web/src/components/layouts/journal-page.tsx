import { PageShell } from '@/components/layouts/page-shell';
import { Button } from '@/components/ui/buttons/button';
import { QueryState } from '@/components/ui/query-state';
import { CARD_SURFACE_CLASS, CARD_SURFACE_STYLE } from '@/components/ui/surface-styles';
import { useJournalEntries } from '@kugelblitz104/habit-tracker-data/features/journal/api/get-journal-entries';
import { useJournalDay } from '@kugelblitz104/habit-tracker-data/features/journal/hooks/use-journal-day';
import { DayCompletedTasks } from '@/features/journal/components/day-completed-tasks';
import { DayCountdowns } from '@/features/journal/components/day-countdowns';
import { DayCreatedTasks } from '@/features/journal/components/day-created-tasks';
import { DayHabits } from '@/features/journal/components/day-habits';
import { DayNavigator } from '@/features/journal/components/day-navigator';
import { DayQualityPicker } from '@/features/journal/components/day-quality-picker';
import { DayTimeLog } from '@/features/journal/components/day-time-log';
import { JournalEditor } from '@/features/journal/components/journal-editor';
import { JOURNAL_IDS, JournalShortcuts } from '@/features/journal/components/journal-shortcuts';
import type { JournalDayField } from '@kugelblitz104/habit-tracker-data/features/journal/utils/day-edits';
import { firstUnwrittenDay } from '@kugelblitz104/habit-tracker-data/features/journal/utils/first-unwritten-day';
import { TaskDetailPane } from '@/features/tasks/components/task-detail-pane';
import { useTaskDetailPane } from '@/features/tasks/hooks/use-task-detail-pane';
import { apiErrorMessage } from '@kugelblitz104/habit-tracker-data/lib/api-error-message';
import { useAuth } from '@/lib/auth-context';
import {
    isValidDay,
    parseLocalDate,
    shiftDay,
    toLocalDateString
} from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { useNow } from '@/lib/use-now';
import { Bell, SkipForward } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { toast } from 'react-toastify';

const GRATITUDE_PROMPT = "Something you're grateful for?";

/** Asked when the profile has set no prompt of its own. There is exactly one
 *  question per box, so this is a heading and never a placeholder. */
const DEFAULT_BODY_PROMPT = 'How did today go?';

/** How far back the catch-up button looks for the last written day. */
const CATCH_UP_LOOKBACK_DAYS = 60;

/** How long "Saved" stays on screen after a successful save. */
const SAVED_NOTICE_MS = 5_000;

const cardClass = `${CARD_SURFACE_CLASS} p-4 sm:p-5`;

/** Whether the cursor is in the body or gratitude box. */
const isWriting = (field: JournalDayField): boolean =>
    field !== 'day_quality' && document.activeElement?.id === JOURNAL_IDS[field];

/**
 * The journal day view: one day's prose, its gratitude answer, its quality
 * word, and the tasks that were actually closed that day.
 *
 * The day is a `?date=` search parameter rather than a second route, so a day
 * is linkable and survives a refresh without adding a route the nav never
 * points at. An absent or malformed value falls back to today.
 *
 * The entry query keeps the previous day's data on screen while the next day
 * loads, so nothing may be edited until `ready` says this day is the one shown.
 */
export const JournalDayPage = () => {
    const { activeProfile, activeProfileId } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    // A minute tick, so a tab left open across midnight rolls over to the new
    // day instead of silently editing yesterday.
    const today = toLocalDateString(useNow());

    const requested = searchParams.get('date');
    const date = isValidDay(requested) ? requested! : today;

    // When the last save succeeded, or null once the receipt has expired.
    const [savedAt, setSavedAt] = useState<number | null>(null);
    useEffect(() => {
        if (savedAt === null) return;
        const timer = setTimeout(() => setSavedAt(null), SAVED_NOTICE_MS);
        return () => clearTimeout(timer);
    }, [savedAt]);

    const day = useJournalDay({
        profileId: activeProfileId,
        date,
        isWriting,
        onSaved: () => setSavedAt(Date.now()),
        onSaveError: (error) => {
            // An earlier "Saved" must not sit beside the error.
            setSavedAt(null);
            toast.error(apiErrorMessage(error, 'Failed to save the entry'));
        }
    });
    const { query: entryQuery, ready, dirty, isSaving, save, discard } = day;
    const canSave = dirty && !isSaving;
    const recentQuery = useJournalEntries({
        profileId: activeProfileId,
        fromDate: shiftDay(today, -(CATCH_UP_LOOKBACK_DAYS - 1)),
        toDate: today
    });
    const catchUpDay = firstUnwrittenDay(recentQuery.data?.entries ?? [], today);
    // Until this day loads, the previous day stays on screen, locked.
    const shown = ready ? day.entry : entryQuery.data;
    const body = shown?.body ?? '';
    const gratitude = shown?.gratitude ?? '';
    const quality = shown?.day_quality ?? null;

    // `setQuality` is a new function on every keystroke. The picker is memoised
    // and needs a callback whose identity never changes, so it calls the latest
    // one through a ref instead.
    const setQualityRef = useRef(day.setQuality);
    setQualityRef.current = day.setQuality;
    const handleQualityChange = useCallback(
        (next: string | null) => setQualityRef.current(next),
        []
    );

    // A day nobody has touched says nothing at all. An edit made while the
    // previous save is settling outranks the receipt for that save: the field
    // on screen is the newer fact.
    const status = isSaving
        ? 'Saving…'
        : dirty
          ? 'Unsaved changes'
          : savedAt !== null
            ? 'Saved'
            : null;

    const gratitudeEnabled = activeProfile?.journal_gratitude_enabled !== false;

    // Opening one of the day's completed tasks. On a wide screen it fills the
    // right-hand pane so the entry stays on screen and in the same scroll
    // position; a narrow screen has no room for a pane, so `selectEdit`
    // navigates to the full-page detail instead, stashing `/journal?date=` so
    // its back link returns to this day rather than to today.
    const { isWide, selectedEditTaskId, editIntent, selectEdit, closeEdit } = useTaskDetailPane();
    const showPane = isWide && selectedEditTaskId !== null;

    // Read after mount, never during render: the server has no Notification
    // API and a first-render read would not match the hydrated markup.
    const [permission, setPermission] = useState<NotificationPermission | null>(null);
    useEffect(() => {
        if ('Notification' in window) setPermission(Notification.permission);
    }, []);
    const canAskForNotifications = permission === 'default' && !!activeProfile?.journal_prompt_time;

    // The journal is opt-in, and its nav tab is hidden when off, so the route
    // bounces rather than showing a surface with nothing behind it.
    if (activeProfile && activeProfile.journal_enabled !== true) {
        return <Navigate to='/' replace />;
    }

    const goToDay = (next: string) => {
        // Today is the default day, so it needs no parameter; that keeps
        // `/journal` a stable link that always means "today".
        setSearchParams(next === today ? {} : { date: next }, { replace: true });
    };

    return (
        <PageShell
            isWide={isWide}
            showPane={showPane}
            pane={
                <TaskDetailPane
                    taskId={selectedEditTaskId}
                    onClose={closeEdit}
                    defaultEditing={editIntent}
                />
            }
        >
            {/* Capped and centred on its own: this is a reading and writing
                column, and full-width prose across a 1080px page is hard to
                track. With the pane open the content track is already about
                that width, so the column fills it instead, which is what puts
                the entry beside the task rather than a band of empty page. */}
            <div className={showPane ? 'w-full' : 'mx-auto w-full max-w-[760px]'}>
                <DayNavigator date={date} today={today} onNavigate={goToDay}>
                    {catchUpDay && (
                        <Button
                            variant='icon'
                            onClick={() => goToDay(catchUpDay)}
                            disabled={catchUpDay === date}
                            title={`Go to the first unwritten day, ${parseLocalDate(
                                catchUpDay
                            ).toLocaleDateString(undefined, {
                                weekday: 'long',
                                month: 'short',
                                day: 'numeric'
                            })} (C)`}
                            aria-keyshortcuts='C'
                        >
                            <SkipForward size={14} />
                            <span>Catch up</span>
                        </Button>
                    )}
                    {canAskForNotifications && (
                        <Button
                            variant='icon'
                            onClick={() => {
                                Notification.requestPermission()
                                    .then(setPermission)
                                    .catch(() => {});
                            }}
                            title='Allow desktop notifications for the reminder time'
                        >
                            <Bell size={14} />
                            <span>Reminders</span>
                        </Button>
                    )}
                    <JournalShortcuts
                        date={date}
                        today={today}
                        catchUpDay={catchUpDay}
                        gratitudeEnabled={gratitudeEnabled}
                        onNavigate={goToDay}
                        onClosePane={showPane ? closeEdit : null}
                    />
                </DayNavigator>

                <QueryState
                    isError={entryQuery.isError}
                    isLoading={entryQuery.isLoading}
                    errorMessage='Failed to load this entry.'
                    loadingMessage='Loading…'
                    size='md'
                    className='mb-4'
                />

                <div className='flex flex-col gap-4'>
                    <section className={cardClass} style={CARD_SURFACE_STYLE}>
                        <JournalEditor
                            id={JOURNAL_IDS.body}
                            prompt={activeProfile?.journal_prompt?.trim() || DEFAULT_BODY_PROMPT}
                            value={body}
                            onChange={(body) => day.edit({ body })}
                            onCommit={save}
                            disabled={!ready}
                        />

                        {gratitudeEnabled && (
                            <div className='mt-5'>
                                <JournalEditor
                                    id={JOURNAL_IDS.gratitude}
                                    prompt={GRATITUDE_PROMPT}
                                    value={gratitude}
                                    onChange={(gratitude) => day.edit({ gratitude })}
                                    onCommit={save}
                                    rows={3}
                                    disabled={!ready}
                                />
                            </div>
                        )}

                        {/* The row keeps its height whether or not it has
                                anything in it, so a status appearing or a save
                                settling never moves the card below. */}
                        <div className='mt-3 flex min-h-[36px] items-center justify-between gap-3 pointer-coarse:min-h-[44px]'>
                            <span
                                aria-live='polite'
                                className='font-mono text-label text-text-faint'
                                style={dirty ? { color: 'var(--color-now-accent)' } : undefined}
                            >
                                {status}
                            </span>
                            <div className='flex items-center gap-2'>
                                {canSave && (
                                    <Button
                                        variant='ghost'
                                        // Keeps focus in the editor, so the
                                        // blur-commit below does not save
                                        // the very edit this button exists
                                        // to throw away.
                                        onMouseDown={(event) => event.preventDefault()}
                                        onClick={discard}
                                    >
                                        Cancel
                                    </Button>
                                )}
                                {/* Blur already commits; this is for anyone
                                        who wants to see the save happen, and
                                        for a keyboard user who never leaves the
                                        field. */}
                                <Button
                                    variant={canSave ? 'primary' : 'ghost'}
                                    onClick={save}
                                    disabled={!canSave}
                                    title='Save (Shift+Enter while writing)'
                                >
                                    Save
                                </Button>
                            </div>
                        </div>
                    </section>

                    <section className={cardClass} style={CARD_SURFACE_STYLE}>
                        <DayQualityPicker
                            value={quality}
                            onChange={handleQualityChange}
                            disabled={!activeProfileId}
                            busy={!ready}
                        />
                    </section>

                    {/* One card, not five: this is the day's record read as a
                        whole, and five floating cards would make five
                        unrelated things out of it. Two columns once there is
                        room, because stacking every section turns a glance
                        into a scroll. */}
                    <section
                        id={JOURNAL_IDS.record}
                        className={`${cardClass} grid gap-6 sm:grid-cols-2`}
                        style={CARD_SURFACE_STYLE}
                    >
                        <DayCompletedTasks
                            profileId={activeProfileId}
                            date={date}
                            onSelectTask={selectEdit}
                            selectedTaskId={selectedEditTaskId}
                        />
                        <DayCreatedTasks
                            profileId={activeProfileId}
                            date={date}
                            onSelectTask={selectEdit}
                            selectedTaskId={selectedEditTaskId}
                        />
                        <DayHabits profileId={activeProfileId} date={date} />
                        <DayTimeLog profileId={activeProfileId} date={date} />
                        <DayCountdowns profileId={activeProfileId} date={date} />
                    </section>
                </div>
            </div>
        </PageShell>
    );
};
