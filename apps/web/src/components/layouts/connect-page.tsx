import { AuthCardLayout } from '@/components/layouts/auth-card-layout';
import { Button } from '@/components/ui/buttons/button';
import { ProfileAvatar } from '@/features/profiles/components/profile-avatar';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from 'habit-tracker-data/api';
import { useAnswerAppRequest } from 'habit-tracker-data/features/connected-apps/api/answer-app-request';
import { useAppRequest } from 'habit-tracker-data/features/connected-apps/api/get-app-request';
import { apiErrorMessage } from 'habit-tracker-data/lib/api-error-message';
import { useState } from 'react';
import { useSearchParams } from 'react-router';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]', '::1'];

const EXPIRED = 'This request has expired. Start again from the app.';

/**
 * Where the API's /authorize sends the browser: approve or decline an app, such
 * as Claude, that wants to use this account. Either answer ends by leaving for
 * the app's own address.
 */
export const ConnectPage = () => {
    const [searchParams] = useSearchParams();
    const requestId = searchParams.get('request');
    const { user, profiles, activeProfileId } = useAuth();
    const requestQuery = useAppRequest(requestId);
    const appRequest = requestQuery.data;

    // Null until the first change, so the active profile can arrive late.
    const [chosenIds, setChosenIds] = useState<number[] | null>(null);
    const selectedIds = chosenIds ?? (activeProfileId == null ? [] : [activeProfileId]);

    const answer = useAnswerAppRequest({
        mutationConfig: {
            onSuccess: ({ redirect_url }) => window.location.assign(redirect_url)
        }
    });
    // Stays busy after success: the page is on its way to the app.
    const isBusy = answer.isPending || answer.isSuccess;

    const toggle = (profileId: number) =>
        setChosenIds(
            selectedIds.includes(profileId)
                ? selectedIds.filter((id) => id !== profileId)
                : [...selectedIds, profileId]
        );

    if (!appRequest) {
        const isExpired =
            !requestId ||
            (requestQuery.error instanceof ApiError && requestQuery.error.status === 404);
        return (
            <AuthCardLayout subtitle='Connect an app'>
                {isExpired ? (
                    <p className='text-body leading-relaxed text-text-secondary'>{EXPIRED}</p>
                ) : requestQuery.isError ? (
                    <div className='space-y-4'>
                        <p className='text-body leading-relaxed text-text-secondary'>
                            Could not load this request.
                        </p>
                        <Button onClick={() => requestQuery.refetch()}>Try again</Button>
                    </div>
                ) : (
                    <p className='font-mono text-label text-text-faint'>Loading…</p>
                )}
            </AuthCardLayout>
        );
    }

    const { app_name: appName, redirect_host: redirectHost } = appRequest;

    return (
        <AuthCardLayout subtitle='Connect an app'>
            <div className='space-y-5'>
                <div className='space-y-1.5'>
                    <h2 className='break-words font-display text-lead font-semibold text-text-primary'>
                        {appName} wants to use your account
                    </h2>
                    {user && (
                        <p className='font-mono text-label text-text-muted'>
                            Signed in as {user.username}
                        </p>
                    )}
                </div>

                <ul className='list-disc space-y-1 pl-5 text-body text-text-secondary'>
                    <li>See, add and change tasks</li>
                    <li>See calendar events</li>
                    <li>It can't delete tasks or change your calendar</li>
                </ul>

                <fieldset disabled={isBusy}>
                    <legend className='mb-2 font-mono text-label font-medium uppercase tracking-[0.12em] text-text-faint'>
                        Profiles it can use
                    </legend>
                    <div className='flex flex-col gap-2'>
                        {profiles.map((profile) => (
                            <label
                                key={profile.id}
                                className='flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[10px] border px-3.5 py-2 text-body text-text-secondary'
                                style={{
                                    backgroundColor: 'rgba(255,255,255,.02)',
                                    borderColor: 'rgba(255,255,255,.07)'
                                }}
                            >
                                <input
                                    type='checkbox'
                                    className='size-4 flex-none'
                                    style={{ accentColor: 'var(--color-now-accent)' }}
                                    checked={selectedIds.includes(profile.id)}
                                    onChange={() => toggle(profile.id)}
                                />
                                <ProfileAvatar profile={profile} size={20} />
                                <span className='min-w-0 truncate'>{profile.name}</span>
                            </label>
                        ))}
                    </div>
                </fieldset>

                <p className='text-meta leading-relaxed text-text-muted'>
                    {LOCAL_HOSTS.includes(redirectHost) ? (
                        <>
                            This app is running on this computer, so its name can't be checked.
                            Approve only if you just started connecting it yourself.
                        </>
                    ) : (
                        <>
                            You'll go back to{' '}
                            <span className='font-semibold text-text-secondary'>
                                {redirectHost}
                            </span>
                            . Approve only if you just started connecting it yourself.
                        </>
                    )}
                </p>

                {answer.isError && (
                    <div role='alert' className='font-mono text-label text-danger'>
                        {apiErrorMessage(answer.error, 'That didn’t work. Please try again.')}
                    </div>
                )}

                <div className='flex gap-2.5'>
                    <Button
                        size='lg'
                        className='flex-1'
                        disabled={isBusy}
                        onClick={() => answer.mutate({ requestId: requestId!, profileIds: null })}
                    >
                        Decline
                    </Button>
                    <Button
                        size='lg'
                        variant='primary'
                        className='flex-1'
                        disabled={isBusy || selectedIds.length === 0}
                        onClick={() =>
                            answer.mutate({ requestId: requestId!, profileIds: selectedIds })
                        }
                    >
                        Approve
                    </Button>
                </div>
            </div>
        </AuthCardLayout>
    );
};
