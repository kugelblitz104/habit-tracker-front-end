import { type AppRequestAnswer, ConnectedAppsService } from '../../../api';
import { defineMutationHook } from '../../../lib/react-query';
import { invalidateConnectedApps } from './query-keys';

type AppRequestAnswerInput = {
    requestId: string;
    /** The profiles the app may use, or null to decline. */
    profileIds: number[] | null;
};

/** The browser must then go to the answer's `redirect_url`, which tells the app. */
export const answerAppRequest = async ({
    requestId,
    profileIds
}: AppRequestAnswerInput): Promise<AppRequestAnswer> =>
    profileIds
        ? await ConnectedAppsService.approveAppRequestConnectedAppsRequestsRequestIdApprovePost(
              requestId,
              { profile_ids: profileIds }
          )
        : await ConnectedAppsService.denyAppRequestConnectedAppsRequestsRequestIdDenyPost(
              requestId
          );

export const useAnswerAppRequest = defineMutationHook(answerAppRequest, (queryClient) => {
    invalidateConnectedApps(queryClient);
});
