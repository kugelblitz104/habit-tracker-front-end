import type { TaskRead } from '@kugelblitz104/habit-tracker-data/api';
import { Input } from '@/components/ui/forms/input';
import { TaskStatus } from '@kugelblitz104/habit-tracker-data/types/types';
import type { DraggableAttributes } from '@dnd-kit/core';
import {
    useEffect,
    useRef,
    useState,
    type AnimationEvent,
    type CSSProperties,
    type KeyboardEvent,
    type ReactNode
} from 'react';
import { useJustCreated } from '@/lib/just-created';
import { StatusControl } from './status-control';

type SubtaskRowProps = {
    subtask: TaskRead;
    /** Change the subtask's status (the round glyph opens the 9-status picker). */
    onStatusChange: (status: TaskStatus) => void;
    /** Commit a new title. When provided, the title becomes click-to-edit. */
    onRename?: (title: string) => void;
    disabled?: boolean;
    /**
     * 'checklist' — SubtaskSection's editable row: a `<li>` with a leading drag
     * handle, the status glyph, a mono title and trailing actions.
     * 'view' — TaskDetailBody's read-only row: status glyph + display-font
     * title, optional trailing actions, no drag handle.
     */
    variant: 'checklist' | 'view';
    /** Trailing actions (rename / move / promote / delete). */
    actions?: ReactNode;
    /** Checklist-only leading drag handle (dnd-kit grip). */
    handle?: ReactNode;
    /** Checklist-only sortable wiring for the `<li>`. */
    setNodeRef?: (node: HTMLElement | null) => void;
    style?: CSSProperties;
    attributes?: DraggableAttributes;
    isDragging?: boolean;
};

/**
 * Shared row chrome for a subtask: the same round status glyph parent tasks use
 * (click to open the 9-status picker) plus the title (struck through + faint
 * when done or cancelled). When `onRename` is supplied the title is
 * click-to-edit inline. Subtasks surface *only* their status — other metadata
 * (priority, notes, …) stays hidden unless the task is promoted to a full task.
 * The two hosts wrap this differently via `variant`.
 */
export const SubtaskRow = ({
    subtask,
    onStatusChange,
    onRename,
    disabled,
    variant,
    actions,
    handle,
    setNodeRef,
    style,
    attributes,
    isDragging
}: SubtaskRowProps) => {
    const status = (subtask.status ?? TaskStatus.OPEN) as TaskStatus;
    // Done and cancelled both read as "settled" — struck through + faint, and
    // (via sortSubtasks) sunk to the bottom of the list.
    const struck = status === TaskStatus.DONE || status === TaskStatus.CANCELLED;

    // Close feedback plays only for a close the user picked here, once the
    // refetch delivers it: the glyph pops (Done's check draws in) and the title
    // dims. Reopening is instant.
    const [pickedClose, setPickedClose] = useState(false);
    const changeStatus = (next: TaskStatus) => {
        setPickedClose(next === TaskStatus.DONE || next === TaskStatus.CANCELLED);
        onStatusChange(next);
    };
    const closing = pickedClose && struck;
    const glyphClass = `flex shrink-0 ${
        closing ? 'motion-safe:animate-pop motion-safe:[&_path]:animate-draw' : ''
    }`;
    const titleMotion = closing ? 'motion-safe:transition-colors' : '';

    // A subtask just added here opens into the list and washes once.
    const [fresh, settle] = useJustCreated('task', subtask.id);
    const freshClass = fresh
        ? 'motion-safe:animate-wash motion-safe:overflow-hidden motion-safe:max-h-16 motion-safe:transition-[max-height,opacity] duration-[280ms] ease-settle motion-safe:starting:max-h-0 motion-safe:starting:opacity-0'
        : '';
    const onAnimationEnd = (e: AnimationEvent) => {
        if (e.animationName === 'wash') settle();
    };

    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(subtask.title);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (editing) inputRef.current?.select();
    }, [editing]);

    const startEdit = () => {
        if (!onRename) return;
        setDraft(subtask.title);
        setEditing(true);
    };
    const commit = () => {
        if (!editing) return;
        setEditing(false);
        const next = draft.trim();
        if (next && next !== subtask.title) onRename?.(next);
    };
    const cancel = () => {
        setEditing(false);
        setDraft(subtask.title);
    };
    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        // Keep Enter/Escape from bubbling to the host pane/editor.
        e.stopPropagation();
        if (e.key === 'Enter') {
            e.preventDefault();
            commit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
        }
    };

    if (variant === 'checklist') {
        return (
            <li
                ref={setNodeRef}
                className={`flex items-center gap-2 border-b py-1.5 ${freshClass}`}
                onAnimationEnd={onAnimationEnd}
                style={{
                    ...style,
                    borderColor: 'var(--surface-input-border)',
                    opacity: isDragging ? 0.5 : 1
                }}
                {...attributes}
            >
                {handle}
                {/* No followUp: a subtask shows only its status, so a block
                    reason or scheduled date would have nowhere to render. One
                    that needs either gets promoted to a full task. */}
                <span className={glyphClass}>
                    <StatusControl
                        status={status}
                        onSelect={changeStatus}
                        band='whenever'
                        disabled={disabled}
                    />
                </span>
                {editing ? (
                    <Input
                        ref={inputRef}
                        tier='compact'
                        type='text'
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onBlur={commit}
                        aria-label='Rename subtask'
                        className='min-w-0 flex-1 bg-transparent'
                        style={{ backgroundColor: 'transparent' }}
                    />
                ) : (
                    <button
                        type='button'
                        onClick={startEdit}
                        disabled={!onRename}
                        title={onRename ? `Rename "${subtask.title}"` : subtask.title}
                        className={`min-w-0 flex-1 truncate text-left font-mono text-meta ${
                            struck ? 'text-text-faint line-through' : 'text-text-secondary'
                        } ${onRename ? 'cursor-text hover:text-text-primary' : 'cursor-default'} ${titleMotion}`}
                    >
                        {subtask.title}
                    </button>
                )}
                {actions}
            </li>
        );
    }

    return (
        <div
            className={`flex items-center gap-2 rounded-button px-1.5 py-1 ${freshClass}`}
            onAnimationEnd={onAnimationEnd}
        >
            {/* No followUp, same reason as the checklist variant above. */}
            <span className={glyphClass}>
                <StatusControl status={status} onSelect={changeStatus} band='whenever' />
            </span>
            {editing ? (
                // `style` (not className) forces the font here: the compact tier sets
                // font-mono/12px via its own classes, and this row's display text is
                // font-display/13px, so a class-only override risks losing to the
                // tier depending on generated-stylesheet order. Inline style always wins.
                <Input
                    ref={inputRef}
                    tier='compact'
                    type='text'
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onBlur={commit}
                    aria-label='Rename subtask'
                    className='min-w-0 flex-1 bg-transparent'
                    style={{
                        backgroundColor: 'transparent',
                        fontFamily: 'var(--font-display)',
                        fontSize: '13px'
                    }}
                />
            ) : (
                <button
                    type='button'
                    onClick={startEdit}
                    disabled={!onRename}
                    title={onRename ? `Rename "${subtask.title}"` : subtask.title}
                    className={`min-w-0 flex-1 truncate text-left font-display text-body ${
                        struck ? 'text-text-faint line-through' : 'text-text-secondary'
                    } ${onRename ? 'cursor-text hover:text-text-primary' : 'cursor-default'} ${titleMotion}`}
                >
                    {subtask.title}
                </button>
            )}
            {actions}
        </div>
    );
};
