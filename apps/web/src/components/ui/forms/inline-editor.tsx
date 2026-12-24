import { CARD_SURFACE_STYLE } from '@/components/ui/surface-styles';
import { Trash2, X } from 'lucide-react';
import type { FormEventHandler, ReactNode } from 'react';

type InlineEditorProps = {
    /** What is being edited, lower case: "habit" gives "Edit habit". */
    noun: string;
    onSubmit: FormEventHandler<HTMLFormElement>;
    /** Leave edit mode without saving. */
    onCancel: () => void;
    /** Open the delete confirmation. No button without it. */
    onDelete?: () => void;
    isSaving: boolean;
    /** The form fields. */
    children: ReactNode;
};

/**
 * The frame of an editor that takes the place of a read view: a mono
 * micro-label and an X outside the card, then the fields, with Delete on the
 * left and Cancel / Save on the right.
 */
export const InlineEditor = ({
    noun,
    onSubmit,
    onCancel,
    onDelete,
    isSaving,
    children
}: InlineEditorProps) => (
    <div className='flex flex-col'>
        <div className='mb-1 flex items-center justify-between'>
            <h2 className='font-mono text-meta font-semibold uppercase tracking-[0.16em] text-text-muted'>
                Edit {noun}
            </h2>
            <button
                type='button'
                onClick={onCancel}
                aria-label='Close editor'
                className='min-h-[24px] min-w-[24px] rounded-full p-1 text-text-faint transition-colors pointer-coarse:min-h-[44px] pointer-coarse:min-w-[44px] hover:text-text-secondary'
            >
                <X size={16} />
            </button>
        </div>
        <div className='flex flex-col gap-3 rounded-card border p-5' style={CARD_SURFACE_STYLE}>
            <form onSubmit={onSubmit}>
                {children}
                <div className='mt-3 flex items-center justify-between gap-2'>
                    {onDelete ? (
                        <button
                            type='button'
                            onClick={onDelete}
                            className='inline-flex min-h-[28px] items-center gap-1.5 rounded-button border px-2.5 py-1.5 font-mono text-meta transition-colors pointer-coarse:min-h-[44px] hover:brightness-125'
                            style={{
                                borderColor: 'var(--danger-border)',
                                color: 'var(--color-danger)'
                            }}
                        >
                            <Trash2 size={13} />
                            Delete {noun}
                        </button>
                    ) : (
                        <span />
                    )}
                    <div className='flex items-center gap-2'>
                        <button
                            type='button'
                            onClick={onCancel}
                            className='min-h-[28px] rounded-button px-3 py-1.5 font-display text-meta text-text-muted transition-colors pointer-coarse:min-h-[44px] hover:text-text-secondary'
                        >
                            Cancel
                        </button>
                        <button
                            type='submit'
                            disabled={isSaving}
                            className='min-h-[28px] rounded-button px-3 py-1.5 font-display text-meta font-semibold transition-opacity pointer-coarse:min-h-[44px] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50'
                            style={{
                                background: 'var(--button-primary-gradient)',
                                color: 'var(--button-primary-text)'
                            }}
                        >
                            {isSaving ? 'Saving…' : 'Save'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    </div>
);
