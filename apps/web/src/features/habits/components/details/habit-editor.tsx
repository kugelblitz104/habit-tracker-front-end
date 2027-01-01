import { frequencyPresetName } from '@kugelblitz104/habit-tracker-data/features/habits/utils/frequency-presets';
import type { HabitRead, HabitUpdate } from '@kugelblitz104/habit-tracker-data/api';
import { InlineEditor } from '@/components/ui/forms/inline-editor';
import { EVERY_DAY } from '@kugelblitz104/habit-tracker-data/features/habits/utils/weekday-mask';
import { sanitizeFormData, sanitizeMultilineText, sanitizeText } from '@/lib/input-sanitization';
import { useRecentColors } from '@/lib/use-recent-colors';
import { FormProvider, useForm, type SubmitHandler } from 'react-hook-form';
import { HabitFormFields, type HabitFormValues } from './habit-form-fields';

type HabitEditorProps = {
    habit: HabitRead;
    /** Persist the merged habit update (wired to the existing updateHabit mutation). */
    onSave: (payload: HabitUpdate) => void | Promise<unknown>;
    /** Leave edit mode without saving. */
    onCancel: () => void;
    /** Open the delete confirmation (mirrors the task editor's in-form Delete). */
    onDelete?: () => void;
    /** Reflects the parent mutation's pending state. */
    isSaving?: boolean;
};

/**
 * Inline habit editor rendered in place of the detail read-view (mirroring the
 * task editor's inline pattern) rather than in a modal. It uses the shared field
 * components (TextField/ColorPicker/FrequencyPicker…) + react-hook-form,
 * sanitizes on submit, and hands a merged HabitUpdate payload up to `onSave`.
 */
export const HabitEditor = ({
    habit,
    onSave,
    onCancel,
    onDelete,
    isSaving = false
}: HabitEditorProps) => {
    const { addRecentColor } = useRecentColors();
    const methods = useForm<HabitFormValues>({
        values: {
            name: habit.name,
            question: habit.question,
            color: habit.color,
            frequency: {
                name: frequencyPresetName(habit.frequency, habit.range),
                frequency: habit.frequency,
                range: habit.range
            },
            category: habit.category ?? '',
            reminder: habit.reminder ?? true,
            reminderTime: (habit.reminder_time ?? '').slice(0, 5),
            reminderDays: habit.reminder_days ?? EVERY_DAY,
            notes: habit.notes ?? ''
        }
    });
    const onSubmit: SubmitHandler<HabitFormValues> = (data) => {
        const sanitized = sanitizeFormData(data, {
            name: sanitizeText,
            question: sanitizeText,
            category: sanitizeText,
            notes: sanitizeMultilineText
        });

        if (data.color.toLowerCase() !== habit.color.toLowerCase()) addRecentColor(data.color);

        onSave({
            name: sanitized.name,
            question: sanitized.question,
            color: sanitized.color,
            frequency: sanitized.frequency.frequency,
            range: sanitized.frequency.range,
            category: sanitized.category ? sanitized.category : null,
            reminder: sanitized.reminder,
            reminder_time: sanitized.reminderTime || null,
            reminder_days: sanitized.reminderDays,
            notes: sanitized.notes
        });
    };

    return (
        <FormProvider {...methods}>
            <InlineEditor
                noun='habit'
                onSubmit={methods.handleSubmit(onSubmit)}
                onCancel={onCancel}
                onDelete={onDelete}
                isSaving={isSaving}
            >
                <HabitFormFields />
            </InlineEditor>
        </FormProvider>
    );
};
