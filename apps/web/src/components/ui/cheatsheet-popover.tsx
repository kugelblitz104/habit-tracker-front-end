import { POPOVER_MOTION_CLASS, POPOVER_PANEL_CLASS, popoverPanelStyle } from '@/components/ui/menu';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { HelpCircle } from 'lucide-react';
import type { Ref } from 'react';

export type CheatsheetRow = { token: string; label: string };

type CheatsheetPopoverProps = {
    /** Heading inside the panel, and the button's tooltip. */
    title: string;
    /** The button's accessible name. */
    label: string;
    rows: readonly CheatsheetRow[];
    footer?: string;
    /** Lets a caller open the panel from a key press. */
    buttonRef?: Ref<HTMLButtonElement>;
    className?: string;
};

/** A `?` button whose popover lists short codes beside what they do. */
export const CheatsheetPopover = ({
    title,
    label,
    rows,
    footer,
    buttonRef,
    className = ''
}: CheatsheetPopoverProps) => (
    <Popover className={`relative shrink-0 ${className}`.trim()}>
        <PopoverButton
            ref={buttonRef}
            className='inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-full p-0.5 text-text-faint outline-none transition-colors pointer-coarse:min-h-[44px] pointer-coarse:min-w-[44px] hover:text-text-secondary'
            aria-label={label}
            title={title}
        >
            <HelpCircle size={15} />
        </PopoverButton>
        <PopoverPanel
            anchor='bottom end'
            transition
            className={`${POPOVER_PANEL_CLASS} ${POPOVER_MOTION_CLASS} mt-1 w-72`}
            style={popoverPanelStyle}
        >
            <div className='flex flex-col gap-1.5 p-1'>
                <p className='px-1 pb-1 font-mono text-label uppercase tracking-[0.12em] text-text-faint'>
                    {title}
                </p>
                {rows.map((row) => (
                    <div key={row.token} className='flex items-baseline gap-2 px-1'>
                        <code
                            className='shrink-0 rounded-[4px] px-1.5 py-0.5 font-mono text-label text-text-secondary'
                            style={{ backgroundColor: 'rgba(255,255,255,.06)' }}
                        >
                            {row.token}
                        </code>
                        <span className='font-display text-meta text-text-muted'>{row.label}</span>
                    </div>
                ))}
                {footer && (
                    <p className='px-1 pt-1 font-mono text-label leading-relaxed text-text-faint'>
                        {footer}
                    </p>
                )}
            </div>
        </PopoverPanel>
    </Popover>
);
