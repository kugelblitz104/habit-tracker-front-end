import { describe, expect, it } from 'vitest';
import { editsAfterSave, unsavedEdits } from './day-edits';

describe('unsavedEdits', () => {
    it('keeps only what differs from the stored day', () => {
        const stored = { body: 'Walked', gratitude: 'Tea', day_quality: 'good' };
        expect(
            unsavedEdits({ body: 'Walked ', gratitude: 'Coffee', day_quality: null }, stored)
        ).toEqual({ gratitude: 'Coffee', day_quality: null });
    });

    it('treats blank text on an unwritten day as no edit', () => {
        expect(unsavedEdits({ body: '  ' }, null)).toEqual({});
    });
});

describe('editsAfterSave', () => {
    it('drops what was saved and keeps what was typed since', () => {
        expect(
            editsAfterSave({ body: 'One two', gratitude: 'Tea' }, { body: 'One', gratitude: 'Tea' })
        ).toEqual({ body: 'One two' });
    });

    it('keeps an edit that the save did not include', () => {
        expect(editsAfterSave({ day_quality: null }, { body: 'One' })).toEqual({
            day_quality: null
        });
    });

    it('keeps trailing spaces only while the field is being written in', () => {
        const edits = { body: 'One ', gratitude: 'Tea' };
        expect(editsAfterSave(edits, edits, () => true)).toEqual({ body: 'One ' });
        expect(editsAfterSave(edits, edits)).toEqual({});
    });
});
