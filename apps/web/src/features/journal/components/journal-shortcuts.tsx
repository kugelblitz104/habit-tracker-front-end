import { CheatsheetPopover, type CheatsheetRow } from '@/components/ui/cheatsheet-popover';
import { shiftDay } from '@kugelblitz104/habit-tracker-data/lib/date-utils';
import { useEffect, useRef } from 'react';

/** Ids the shortcuts use to find the parts of the page they move focus to. */
export const JOURNAL_IDS = {
    date: 'journal-date',
    body: 'journal-body',
    gratitude: 'journal-gratitude',
    quality: 'journal-quality',
    record: 'journal-record'
} as const;

type JournalShortcutsProps = {
    /** The day on screen, `YYYY-MM-DD`. */
    date: string;
    /** Today in the browser's zone, the furthest day forward. */
    today: string;
    /** The first unwritten day, or null when there is nothing to catch up on. */
    catchUpDay: string | null;
    gratitudeEnabled: boolean;
    onNavigate: (date: string) => void;
    /** Closes the task pane, or null while it is shut. */
    onClosePane: (() => void) | null;
};

/** Menus and dialogs own every key pressed inside them. */
const OVERLAY_SELECTOR = '[role="dialog"], [role="menu"], [role="listbox"]';

const isRadio = (target: HTMLElement): boolean =>
    target instanceof HTMLInputElement && target.type === 'radio';

const isTyping = (target: HTMLElement): boolean =>
    target.isContentEditable ||
    (['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) && !isRadio(target));

const focusById = (id: string) => document.getElementById(id)?.focus();

/** The chosen word's chip, or the first one. Focusing a radio does not pick it. */
const focusQuality = () => {
    const group = document.getElementById(JOURNAL_IDS.quality);
    const chip =
        group?.querySelector<HTMLInputElement>('input:checked') ??
        group?.querySelector<HTMLInputElement>('input');
    chip?.focus();
};

/** Moves through the day's tasks, stopping at either end. */
const focusTask = (step: 1 | -1) => {
    const rows = [
        ...document.querySelectorAll<HTMLElement>(`#${JOURNAL_IDS.record} button:not(:disabled)`)
    ];
    const current = rows.indexOf(document.activeElement as HTMLElement);
    const next = current === -1 ? (step === 1 ? 0 : rows.length - 1) : current + step;
    rows[next]?.focus();
};

/**
 * The journal's keyboard shortcuts and the `?` list that documents them.
 *
 * Single letters, so they are ignored while typing and with a modifier held.
 * Escape is the way out of a field, which is what brings the letters back; the
 * editors commit on blur, so leaving that way keeps what was written.
 */
export const JournalShortcuts = ({
    date,
    today,
    catchUpDay,
    gratitudeEnabled,
    onNavigate,
    onClosePane
}: JournalShortcutsProps) => {
    const helpRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
            const target = e.target as HTMLElement;
            if (target.closest(OVERLAY_SELECTOR)) return;

            if (e.key === 'Escape') {
                const field = target.closest(
                    `#${JOURNAL_IDS.date}, #${JOURNAL_IDS.body}, #${JOURNAL_IDS.gratitude}, #${JOURNAL_IDS.quality}`
                );
                if (field) target.blur();
                // A field in the task pane may hold unsaved text, so Escape there is not ours.
                else if (onClosePane && !isTyping(target)) onClosePane();
                return;
            }

            if (isTyping(target)) return;
            // `?` needs Shift on most layouts; nothing else here takes it.
            if (e.shiftKey && e.key !== '?') return;
            // Arrows on a chip move between chips.
            if (isRadio(target) && e.key.startsWith('Arrow')) return;

            switch (e.key.toLowerCase()) {
                case 'arrowleft':
                    onNavigate(shiftDay(date, -1));
                    break;
                case 'arrowright':
                    if (date >= today) return;
                    onNavigate(shiftDay(date, 1));
                    break;
                case 't':
                    onNavigate(today);
                    break;
                case 'c':
                    if (!catchUpDay) return;
                    onNavigate(catchUpDay);
                    break;
                case 'd':
                    focusById(JOURNAL_IDS.date);
                    break;
                case 'e':
                    focusById(JOURNAL_IDS.body);
                    break;
                case 'g':
                    if (!gratitudeEnabled) return;
                    focusById(JOURNAL_IDS.gratitude);
                    break;
                case 'q':
                    focusQuality();
                    break;
                case 'j':
                    focusTask(1);
                    break;
                case 'k':
                    focusTask(-1);
                    break;
                case '?':
                    // Focused first, so Escape reaches the popover and closes it.
                    helpRef.current?.focus();
                    helpRef.current?.click();
                    break;
                default:
                    return;
            }
            e.preventDefault();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [date, today, catchUpDay, gratitudeEnabled, onNavigate, onClosePane]);

    const rows: CheatsheetRow[] = [
        { token: '← →', label: 'Previous or next day' },
        { token: 'T', label: 'Today' },
        { token: 'C', label: 'Catch up on the first unwritten day' },
        { token: 'D', label: 'Pick a date' },
        { token: 'E', label: 'Write the entry' },
        ...(gratitudeEnabled ? [{ token: 'G', label: 'Write the gratitude answer' }] : []),
        { token: 'Q', label: 'Day quality, then arrows or Space' },
        { token: 'J K', label: 'Next or previous task, Enter to open' },
        { token: '⇧↵', label: 'Save while writing' },
        { token: 'Esc', label: 'Leave a field or close the task' },
        { token: '?', label: 'Show this list' }
    ];

    return (
        <CheatsheetPopover
            title='Keyboard shortcuts'
            label='Keyboard shortcuts'
            rows={rows}
            buttonRef={helpRef}
            className='pointer-coarse:hidden'
        />
    );
};
