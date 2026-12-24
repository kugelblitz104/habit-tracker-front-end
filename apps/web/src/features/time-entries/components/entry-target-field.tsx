import type { EntryTarget } from '../hooks/use-entry-target';
import { ProjectSelect } from './project-select';
import { TaskSelect } from './task-select';

const OPTIONS = [
    { type: 'task', label: 'Task' },
    { type: 'project', label: 'Project' }
] as const;

/** The Task / Project switch of an entry target. */
export const EntryTargetToggle = ({
    target,
    className = ''
}: {
    target: EntryTarget;
    className?: string;
}) => (
    <div
        className={`inline-flex items-center gap-1 rounded-chip border p-0.5 ${className}`}
        style={{ borderColor: 'var(--surface-input-border)' }}
    >
        {OPTIONS.map((option) => {
            const selected = target.type === option.type;
            return (
                <button
                    key={option.type}
                    type='button'
                    onClick={() => target.setType(option.type)}
                    aria-pressed={selected}
                    className='min-h-[24px] rounded-chip px-3 py-1 font-mono text-label uppercase tracking-[0.08em] transition-colors pointer-coarse:min-h-[44px]'
                    style={{
                        backgroundColor: selected ? 'rgba(255,255,255,.06)' : 'transparent',
                        color: selected ? 'var(--color-now-accent)' : 'var(--color-text-muted)'
                    }}
                >
                    {option.label}
                </button>
            );
        })}
    </div>
);

type EntryTargetSelectProps = {
    target: EntryTarget;
    profileId: number | null | undefined;
    disabled?: boolean;
    /** The select's id becomes `<idPrefix>-task` or `<idPrefix>-project`. */
    idPrefix: string;
};

/** The task or project dropdown, whichever the switch has chosen. */
export const EntryTargetSelect = ({
    target,
    profileId,
    disabled,
    idPrefix
}: EntryTargetSelectProps) =>
    target.type === 'task' ? (
        <TaskSelect
            profileId={profileId}
            value={target.taskId}
            onChange={target.setTaskId}
            disabled={disabled}
            id={`${idPrefix}-task`}
        />
    ) : (
        <ProjectSelect
            profileId={profileId}
            value={target.projectId}
            onChange={target.setProjectId}
            disabled={disabled}
            id={`${idPrefix}-project`}
        />
    );
