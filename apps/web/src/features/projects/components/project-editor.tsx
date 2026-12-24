import type { ProjectRead, ProjectUpdate } from '@kugelblitz104/habit-tracker-data/api';
import { InlineEditor } from '@/components/ui/forms/inline-editor';
import { sanitizeFormData, sanitizeMultilineText, sanitizeText } from '@/lib/input-sanitization';
import { useRecentColors } from '@/lib/use-recent-colors';
import { FormProvider, useForm, type SubmitHandler } from 'react-hook-form';
import { ProjectFormFields, type ProjectFormValues } from './project-form-fields';

type ProjectEditorProps = {
    project: ProjectRead;
    /** Persist the merged project update (wired to the updateProject mutation). */
    onSave: (payload: ProjectUpdate) => void | Promise<unknown>;
    /** Leave edit mode without saving. */
    onCancel: () => void;
    /** Open the delete confirmation (mirrors the habit editor's in-form Delete). */
    onDelete?: () => void;
    /** Reflects the parent mutation's pending state. */
    isSaving?: boolean;
};

/**
 * Inline project editor rendered in place of the project read-view, mirroring
 * the habit editor's inline pattern (mono micro-label header + X, card surface,
 * shared TextField/ColorPicker primitives, Delete left / Cancel-Save right).
 */
export const ProjectEditor = ({
    project,
    onSave,
    onCancel,
    onDelete,
    isSaving = false
}: ProjectEditorProps) => {
    const { addRecentColor } = useRecentColors();
    const methods = useForm<ProjectFormValues>({
        values: {
            name: project.name,
            color: project.color,
            notes: project.notes ?? ''
        }
    });

    const onSubmit: SubmitHandler<ProjectFormValues> = (data) => {
        const sanitized = sanitizeFormData(data, {
            name: sanitizeText,
            notes: sanitizeMultilineText
        });

        if (data.color.toLowerCase() !== project.color.toLowerCase()) addRecentColor(data.color);

        onSave({
            name: sanitized.name,
            color: sanitized.color,
            notes: sanitized.notes ? sanitized.notes : null
        });
    };

    return (
        <FormProvider {...methods}>
            <InlineEditor
                noun='project'
                onSubmit={methods.handleSubmit(onSubmit)}
                onCancel={onCancel}
                onDelete={onDelete}
                isSaving={isSaving}
            >
                <ProjectFormFields />
            </InlineEditor>
        </FormProvider>
    );
};
