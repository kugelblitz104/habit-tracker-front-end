import type { JournalEntryRead } from '../../../api';

/** The writable fields of a day. A missing field is one that was not edited. */
export type JournalDayFields = Pick<JournalEntryRead, 'body' | 'gratitude' | 'day_quality'>;
export type JournalDayField = keyof JournalDayFields;

/** Whitespace-only prose is nothing written, which is the server's rule too. */
export const trimmedOrNull = (value: string | null | undefined): string | null =>
    value?.trim() || null;

const pick = (
    edits: JournalDayFields,
    keep: (field: JournalDayField, value: string | null | undefined) => boolean
): JournalDayFields =>
    Object.fromEntries(
        Object.entries(edits).filter(([field, value]) => keep(field as JournalDayField, value))
    );

/** The edits that differ from what is stored. */
export const unsavedEdits = (
    edits: JournalDayFields,
    stored: JournalDayFields | null | undefined
): JournalDayFields =>
    pick(edits, (field, value) => trimmedOrNull(value) !== trimmedOrNull(stored?.[field]));

/**
 * The edits left once `saved` has been stored: anything typed while the save
 * was on its way. A field still being written in also keeps its edit when it
 * ends in spaces, so the trimmed stored text does not replace it mid-sentence.
 */
export const editsAfterSave = (
    edits: JournalDayFields,
    saved: JournalDayFields,
    isWriting: (field: JournalDayField) => boolean = () => false
): JournalDayFields =>
    pick(
        edits,
        (field, value) =>
            saved[field] !== value ||
            (isWriting(field) && (value ?? '') !== (trimmedOrNull(value) ?? ''))
    );
