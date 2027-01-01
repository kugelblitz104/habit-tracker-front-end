/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AppRequestAnswer } from '../models/AppRequestAnswer';
import type { AppRequestApproval } from '../models/AppRequestApproval';
import type { AppRequestRead } from '../models/AppRequestRead';
import type { ConnectedAppList } from '../models/ConnectedAppList';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ConnectedAppsService {
    /**
     * List connected apps
     * List the apps the current user has connected, newest first.
     * @returns ConnectedAppList Successful Response
     * @throws ApiError
     */
    public static listConnectedAppsConnectedAppsGet(): CancelablePromise<ConnectedAppList> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/connected-apps/',
            errors: {
                404: `Not found`,
            },
        });
    }
    /**
     * Disconnect an app
     * Disconnect an app. Its tokens stop working immediately.
     * @param connectionId
     * @returns void
     * @throws ApiError
     */
    public static disconnectAppConnectedAppsConnectionIdDelete(
        connectionId: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/connected-apps/{connection_id}',
            path: {
                'connection_id': connectionId,
            },
            errors: {
                404: `Not found`,
                422: `Validation Error`,
            },
        });
    }
    /**
     * Get an app's request to connect
     * Describe an app that is waiting for approval, for the approval page.
     * @param requestId
     * @returns AppRequestRead Successful Response
     * @throws ApiError
     */
    public static readAppRequestConnectedAppsRequestsRequestIdGet(
        requestId: string,
    ): CancelablePromise<AppRequestRead> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/connected-apps/requests/{request_id}',
            path: {
                'request_id': requestId,
            },
            errors: {
                404: `Not found`,
                422: `Validation Error`,
            },
        });
    }
    /**
     * Approve an app
     * Let the app use the tasks and calendar of the given profiles. The browser
     * must then go to **redirect_url**, which finishes connecting.
     *
     * - **profile_ids**: The current user's profiles that the app may use
     * @param requestId
     * @param requestBody
     * @returns AppRequestAnswer Successful Response
     * @throws ApiError
     */
    public static approveAppRequestConnectedAppsRequestsRequestIdApprovePost(
        requestId: string,
        requestBody: AppRequestApproval,
    ): CancelablePromise<AppRequestAnswer> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/connected-apps/requests/{request_id}/approve',
            path: {
                'request_id': requestId,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                404: `Not found`,
                422: `Validation Error`,
            },
        });
    }
    /**
     * Decline an app
     * Decline the app. The browser must then go to **redirect_url**, which tells
     * the app.
     * @param requestId
     * @returns AppRequestAnswer Successful Response
     * @throws ApiError
     */
    public static denyAppRequestConnectedAppsRequestsRequestIdDenyPost(
        requestId: string,
    ): CancelablePromise<AppRequestAnswer> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/connected-apps/requests/{request_id}/deny',
            path: {
                'request_id': requestId,
            },
            errors: {
                404: `Not found`,
                422: `Validation Error`,
            },
        });
    }
}
