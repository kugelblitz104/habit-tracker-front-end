import type { ProfileRead, ProfileUpdate } from '../../../api';
import { ProfilesService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateProfiles, profileKeys } from './query-keys';

export type UpdateProfileInput = {
    profileId: number;
    data: ProfileUpdate;
};

export const updateProfile = async ({
    profileId,
    data
}: UpdateProfileInput): Promise<ProfileRead> => {
    return await ProfilesService.patchProfileProfilesProfileIdPatch(profileId, data);
};

export const useUpdateProfile = defineMutationHook(updateProfile, (queryClient, data) => {
    invalidateProfiles(queryClient);
    queryClient.invalidateQueries({
        queryKey: profileKeys.detail(data.id)
    });
});
