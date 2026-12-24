import { TasksService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateTasks } from './query-keys';
import { projectKeys } from '../../projects/api/query-keys';

export const deleteTask = async (taskId: number): Promise<unknown> => {
    return await TasksService.deleteTaskTasksTaskIdDelete(taskId);
};

export const useDeleteTask = defineMutationHook(deleteTask, (queryClient) => {
    // The profile/project scope is unknown from the id alone, so refresh
    // all task lists and all project data (list + details) — this keeps
    // the /projects/:id "N open · N done" + progress bar in sync after a
    // delete.
    invalidateTasks(queryClient);
    queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    queryClient.invalidateQueries({ queryKey: projectKeys.details() });
});
