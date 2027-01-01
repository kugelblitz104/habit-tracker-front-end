import { ProfilesService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateProfiles } from './query-keys';

export const deleteProfile = async (profileId: number): Promise<unknown> => {
    return await ProfilesService.deleteProfileProfilesProfileIdDelete(profileId);
};

export const useDeleteProfile = defineMutationHook(deleteProfile, (queryClient) => {
    invalidateProfiles(queryClient);
});
