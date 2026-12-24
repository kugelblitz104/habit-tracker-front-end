import { useState } from 'react';

/** What a time entry is attached to: a task, a project, or nothing. */
export const useEntryTarget = () => {
    const [type, setType] = useState<'task' | 'project'>('task');
    const [taskId, setTaskId] = useState<number | null>(null);
    const [projectId, setProjectId] = useState<number | null>(null);

    return {
        type,
        setType,
        taskId,
        setTaskId,
        projectId,
        setProjectId,
        /** The fields to send: only the id of the side that is showing. */
        payload: {
            task_id: type === 'task' ? taskId : null,
            project_id: type === 'project' ? projectId : null
        },
        reset: () => {
            setType('task');
            setTaskId(null);
            setProjectId(null);
        }
    };
};

export type EntryTarget = ReturnType<typeof useEntryTarget>;
