import { CheatsheetPopover, type CheatsheetRow } from '@/components/ui/cheatsheet-popover';
import type { HighlightSegment } from '@/components/ui/forms/highlighted-input';
import { X } from 'lucide-react';

/**
 * The parts the task and countdown quick-capture bars share: the token pills,
 * the `?` cheatsheet, and the pure helper behind them. The scanning loops
 * of the two parsers stay separate on purpose (see ROADMAP Low priority).
 */

const isWhitespace = (segment?: HighlightSegment) =>
    !!segment && segment.type === 'text' && /^\s+$/.test(segment.text);

/**
 * The raw input with the first token of `type` removed, plus one adjacent
 * whitespace run so no double space is left. Null when no such token exists.
 * Relies on both parsers emitting whitespace runs as their own `'text'` segments.
 */
export const removeSegmentToken = (segments: HighlightSegment[], type: string): string | null => {
    const idx = segments.findIndex((s) => s.type === type);
    if (idx === -1) return null;
    let start = idx;
    let count = 1;
    if (isWhitespace(segments[idx + 1])) {
        count = 2; // token + trailing space
    } else if (isWhitespace(segments[idx - 1])) {
        start = idx - 1; // leading space + token
        count = 2;
    }
    const rest = [...segments];
    rest.splice(start, count);
    return rest
        .map((s) => s.text)
        .join('')
        .replace(/^\s+/, '');
};

export type TokenPill<T extends string> = { type: T; label: string };

/**
 * Removable pills for the tokens parsed so far. The pill's own height IS the
 * X's height, so a floor on the X sets the chip: a coarse 44px one made these
 * 46px-tall slabs. The X keeps a 24px box (SC 2.5.8 AA) and takes no coarse
 * bump. hit-target is NOT the alternative: this row wraps at gap-1.5, so 44px
 * overlays overlap the row above as well as the pill beside them, and a tap
 * then clears the wrong token.
 */
export const TokenPillRow = <T extends string>({
    pills,
    onRemove
}: {
    pills: TokenPill<T>[];
    onRemove: (type: T) => void;
}) =>
    pills.length > 0 ? (
        <div className='mt-2 flex flex-wrap items-center gap-1.5'>
            {pills.map((pill) => (
                <span
                    key={pill.type}
                    className='inline-flex min-h-[24px] items-center gap-1 rounded-chip border pl-2 pr-1 font-mono text-label text-text-secondary'
                    style={{
                        backgroundColor: 'var(--surface-input-bg)',
                        borderColor: 'var(--surface-input-border)'
                    }}
                >
                    {pill.label}
                    <button
                        type='button'
                        onClick={() => onRemove(pill.type)}
                        aria-label={`Remove ${pill.label}`}
                        data-target-exempt='inline'
                        className='inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-text-faint transition-colors hover:text-text-primary'
                    >
                        <X size={11} />
                    </button>
                </span>
            ))}
        </div>
    ) : null;

/** The `?` popover listing a bar's quick-add tokens. */
export const TokenCheatsheetPopover = ({ rows }: { rows: CheatsheetRow[] }) => (
    <CheatsheetPopover
        title='Quick-add tokens'
        label='Quick-add token help'
        rows={rows}
        footer='Dates also take today, tom, weekday names (fri), +3d.'
    />
);
